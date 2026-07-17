import type {
  DashboardSummary,
  FeatureImportanceRecord,
  GeoJsonFeatureCollection,
  PredictionRequest,
  PredictionResponse,
  PropertyExplanation,
  PropertyRecordResponse,
  PropertySearchRecord,
  ZoneSummaryRecord,
} from '../types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

const RETRY_DELAY_MS = 700;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const isGet = !options?.method || options.method.toUpperCase() === 'GET';
  const attempts = isGet ? 2 : 1;
  let lastStatus: number | undefined;

  const token = localStorage.getItem('valuation_auth_token');
  const headers = new Headers(options?.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const mergedOptions = { ...options, headers };

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const response = await fetch(`${API_BASE_URL}${path}`, mergedOptions);
    if (response.status === 401) {
      localStorage.removeItem('valuation_auth_token');
      window.dispatchEvent(new Event('valuation_unauthorized'));
    }
    if (response.ok) {
      return response.json() as Promise<T>;
    }

    lastStatus = response.status;
    const shouldRetry = isGet && attempt < attempts && response.status >= 500;
    if (shouldRetry) {
      await delay(RETRY_DELAY_MS);
      continue;
    }
    throw new Error(`Request failed for ${path}: ${response.status}`);
  }

  throw new Error(`Request failed for ${path}: ${lastStatus ?? 'unknown'}`);
}

export const api = {
  getSummary: () => request<DashboardSummary>('/summary'),
  getZones: async () => (await request<{ results: ZoneSummaryRecord[] }>('/zones')).results,
  getZonesGeoJson: () => request<GeoJsonFeatureCollection>('/zones/geojson'),
  getGlobalFeatureImportance: async () => (await request<{ results: FeatureImportanceRecord[] }>('/explanations/global?limit=20')).results,
  getSampleExplanations: async () => (await request<{ results: PropertyExplanation[] }>('/explanations/samples')).results,
  getProperties: async (district?: string, mouza?: string, limit = 50) => {
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    if (district) params.set('district', district);
    if (mouza) params.set('mouza', mouza);
    return (await request<{ results: PropertySearchRecord[] }>(`/properties?${params.toString()}`)).results;
  },
  getProperty: (propertyId: string) => request<PropertyRecordResponse>(`/property/${propertyId}`),
  getPropertyExplanation: async (propertyId: string) => (await request<{ payload: PropertyExplanation }>(`/valuation-explanation/${propertyId}`)).payload,
  getMvdbStatus: () => request<Record<string, unknown>>('/mvdb-status'),
  predict: (payload: PredictionRequest) =>
    request<PredictionResponse>('/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  getHistory: () =>
    request<Array<{ id: string; filename: string; timestamp: string; row_count: number }>>('/history'),
  getHistoryDetail: (id: string) =>
    request<PredictionResponse>(`/history/${id}`),
  login: (payload: Record<string, string>) =>
    request<{ token: string; username: string }>('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  register: (payload: Record<string, string>) =>
    request<{ success: boolean; message: string }>('/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
};
