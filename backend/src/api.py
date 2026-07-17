from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
import time
from backend.src.utils.security import sign_jwt, verify_jwt

from backend.src.config import settings
from backend.src.schemas.explanation import (
    FeatureImportanceResponse,
    PropertyExplanationResponse,
    SampleExplanationsResponse,
)
from backend.src.schemas.prediction import (
    PredictionRequest,
    PredictionResponse,
    PropertyRecordResponse,
    PropertySearchResponse,
)
from backend.src.schemas.summary import DashboardSummaryResponse, HealthResponse, MVDBStatusResponse
from backend.src.schemas.zone import ZoneDetailResponse, ZoneGeoJSONResponse, ZoneSummaryListResponse
from backend.src.services.dashboard_service import get_dashboard_summary
from backend.src.services.explanation_service import (
    get_global_feature_importance,
    get_property_explanation,
    get_sample_explanations,
)
from backend.src.services.prediction_service import get_property_by_id, list_properties
from backend.src.services.auth_service import register_user, authenticate_user
from backend.src.services.inference_service import predict_records
from backend.src.services.zone_service import get_zone_by_id, get_zone_geojson, get_zone_summary_records
from backend.src.services.artifact_service import load_mvdb_summary, validate_required_artifacts, warm_artifact_caches
from backend.src.services.history_service import save_upload_history, load_history_index, get_upload_history_detail

LOGGER = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_: FastAPI):
    missing_artifacts = validate_required_artifacts()
    if missing_artifacts:
        raise RuntimeError(f'Missing required API artifacts: {", ".join(missing_artifacts)}')
    warm_artifact_caches()
    LOGGER.info(
        'API startup complete on %s:%s with allowed origins: %s',
        settings.api_host,
        settings.api_port,
        settings.cors_allowed_origins_list,
    )
    yield

app = FastAPI(
    title='AI Property Valuation PoC API',
    version='0.1.0',
    description='Artifact-driven API for valuation metrics, AI zones, property lookup, and explainability.',
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_allowed_origins_list,
    allow_credentials=False,
    allow_methods=['*'],
    allow_headers=['*'],
)


class LoginRequest(BaseModel):
    username: str
    password: str


class LoginResponse(BaseModel):
    token: str
    username: str


class RegisterRequest(BaseModel):
    username: str
    password: str
    full_name: str
    department: str


class RegisterResponse(BaseModel):
    success: bool
    message: str


security_scheme = HTTPBearer(auto_error=False)


def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(security_scheme)) -> dict:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Missing authorization token',
            headers={'WWW-Authenticate': 'Bearer'},
        )
    token = credentials.credentials
    payload = verify_jwt(token, settings.jwt_secret)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail='Invalid or expired authorization token',
            headers={'WWW-Authenticate': 'Bearer'},
        )
    return payload


@app.post('/login', response_model=LoginResponse)
def login(request: LoginRequest) -> LoginResponse:
    user = authenticate_user(request.username, request.password)
    if user:
        expiration = time.time() + 24 * 60 * 60
        payload = {
            'sub': user['username'],
            'exp': expiration,
            'role': user['role']
        }
        token = sign_jwt(payload, settings.jwt_secret)
        return LoginResponse(token=token, username=user['username'])
        
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail='Invalid username or password',
    )


@app.post('/register', response_model=RegisterResponse)
def register(request: RegisterRequest) -> RegisterResponse:
    success = register_user(
        username=request.username,
        password=request.password,
        full_name=request.full_name,
        department=request.department
    )
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail='Username is already taken',
        )
    return RegisterResponse(success=True, message='User registered successfully')


@app.get('/health', response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status='ok')


@app.get('/summary', response_model=DashboardSummaryResponse, dependencies=[Depends(get_current_user)])
def summary() -> DashboardSummaryResponse:
    return DashboardSummaryResponse(**get_dashboard_summary())


@app.get('/properties', response_model=PropertySearchResponse, dependencies=[Depends(get_current_user)])
def properties(
    limit: int = Query(default=25, ge=1, le=200),
    district: str | None = None,
    mouza: str | None = None,
) -> PropertySearchResponse:
    return PropertySearchResponse(results=list_properties(limit=limit, district=district, mouza=mouza))


@app.get('/property/{property_id}', response_model=PropertyRecordResponse, dependencies=[Depends(get_current_user)])
def property_detail(property_id: str) -> PropertyRecordResponse:
    try:
        payload = get_property_by_id(property_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=f'Property {property_id} not found') from exc
    return PropertyRecordResponse(property_id=property_id, payload=payload)


@app.post('/predict', response_model=PredictionResponse, dependencies=[Depends(get_current_user)])
def predict(request: PredictionRequest) -> PredictionResponse:
    try:
        results, summary = predict_records(request.records)
        try:
            filename = request.filename or "bulk_upload.xlsx"
            save_upload_history(filename, results, summary)
        except Exception as hist_err:
            LOGGER.error("Failed to save upload history: %s", hist_err)
    except ValueError as exc:
        LOGGER.exception("Error in /predict endpoint:")
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return PredictionResponse(results=results, summary=summary)


@app.get('/history', dependencies=[Depends(get_current_user)])
def get_history() -> list[dict[str, Any]]:
    return load_history_index()


@app.get('/history/{history_id}', dependencies=[Depends(get_current_user)])
def get_history_detail(history_id: str) -> dict[str, Any]:
    detail = get_upload_history_detail(history_id)
    if not detail:
        raise HTTPException(status_code=404, detail=f"History record {history_id} not found")
    return detail


@app.get('/zones', response_model=ZoneSummaryListResponse, dependencies=[Depends(get_current_user)])
def zones() -> ZoneSummaryListResponse:
    return ZoneSummaryListResponse(results=get_zone_summary_records())


@app.get('/zones/geojson', response_model=ZoneGeoJSONResponse, dependencies=[Depends(get_current_user)])
def zones_geojson() -> ZoneGeoJSONResponse:
    try:
        payload = get_zone_geojson()
        return ZoneGeoJSONResponse(**payload)
    except Exception as exc:  # pragma: no cover - defensive fallback for large/invalid geo artifacts
        LOGGER.exception('Failed to load /zones/geojson payload: %s', exc)
        return ZoneGeoJSONResponse(type='FeatureCollection', features=[])


@app.get('/zones/{zone_id}', response_model=ZoneDetailResponse, dependencies=[Depends(get_current_user)])
def zone_detail(zone_id: str) -> ZoneDetailResponse:
    try:
        payload = get_zone_by_id(zone_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=f'Zone {zone_id} not found') from exc
    return ZoneDetailResponse(payload=payload)


@app.get('/explanations/global', response_model=FeatureImportanceResponse, dependencies=[Depends(get_current_user)])
def explanations_global(limit: int = Query(default=25, ge=1, le=200)) -> FeatureImportanceResponse:
    return FeatureImportanceResponse(results=get_global_feature_importance(limit=limit))


@app.get('/explanations/samples', response_model=SampleExplanationsResponse, dependencies=[Depends(get_current_user)])
def explanations_samples() -> SampleExplanationsResponse:
    return SampleExplanationsResponse(results=get_sample_explanations())


@app.get('/valuation-explanation/{property_id}', response_model=PropertyExplanationResponse, dependencies=[Depends(get_current_user)])
def valuation_explanation(property_id: str) -> PropertyExplanationResponse:
    try:
        payload = get_property_explanation(property_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=f'Property {property_id} not found') from exc
    return PropertyExplanationResponse(payload=payload)


@app.get('/mvdb-status', response_model=MVDBStatusResponse, dependencies=[Depends(get_current_user)])
def mvdb_status() -> MVDBStatusResponse:
    payload = load_mvdb_summary()
    return MVDBStatusResponse(**payload)
