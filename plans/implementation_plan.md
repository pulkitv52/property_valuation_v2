# Infrastructure-Led Property Price Inflation & Future Valuation Engine
## Data-Grounded Implementation Plan

---

## What the Data Actually Contains

After full inspection of all 5 data layers, here is exactly what we are working with:

### Transaction Data — `cleaned_transactions.parquet`
**297,437 rows | 58 columns | 0% nulls on core fields**

| Field | Coverage | Key Values |
|---|---|---|
| `Deed_Year` | 297K rows | **1993, 2005, 2010–2026** (19 distinct years) |
| `query_year` | 297K rows | **2015–2026** (12 distinct years) |
| `Date_of_Registration` | 297K rows | Full timestamp, range 1993–2026 |
| `property_district_Name` | 297K rows | **Howrah, Paschim Bardhaman, Purba Bardhaman** |
| `Mouza_Name` | 297K rows | **57 unique mouzas** |
| `PS_Name` | 297K rows | **5 PS zones**: Barddhaman, Kanksa, New Township, Panchla, Sankrail |
| `ps_code` | 297K rows | 1, 8, 9, 19, 20 |
| `mouza_code` | 297K rows | 45 unique codes |
| `Zone_no` | 297K rows | Zones 0–5 |
| `Flat_or_Land` | 297K rows | Land: 176,394 \| Flat: 121,043 |
| `market_value` (Rs) | 297K rows | min=Rs2 \| median=Rs4.1L \| max=Rs97Cr |
| `value_per_area` (Rs/sqft) | 297K rows | min=Rs45 \| **median=Rs1,202** \| max=Rs9,950 |
| `setforth_value` | 297K rows | Govt circle rate benchmark |
| `Area` | 297K rows | Sqft (after standardization). Median=653 sqft |
| `Transaction_Name` | 297K rows | 67 types — Sale Document (183K), Gift (41K), Lease (14K) |
| `Urban` / `Rural` | 297K rows | Urban: 77,847 \| Rural: 219,590 |
| `Proposed_Land_use_Name` | 178K rows | Bastu (121K), Industrial (13K), Pukur (3.6K) |
| `Nature_Land_use_Name` | 178K rows | Sali (38K), Bastu (36K), Danga (26K) |
| `Road_Name` | 80K rows (73% null) | 276 named roads |
| `Approach_Road_Width` | 297K rows | 0–150 ft |
| `Litigated_Property` | 297K rows | NO: 297,413 \| YES: 24 (negligible) |
| `Registration_district_Name` | 297K rows | 11 registration districts |
| `Special_project_Name` | 296K rows | 25 special zone codes |

---

### Facilities GIS — `facilities_gis.parquet`
**238 facilities | 21 columns | CRS: EPSG:32645 (UTM Zone 45N)**

| Field | Values |
|---|---|
| `Facility_T` | **22 types**: Health Facility (PHC/Private/Govt), Educational Institute (Primary/High/HS/Professional/UG), ICDS Centre, National or State Highway, Fair Price Shop, Police Station, Panchayat/ULB Office, Religious/Tourist, Burning Ghat/Burial |
| `District_N` | HOWRAH, PASCHIM BARDHAMAN, PURBA BARDHHAMAN |
| `Block__ULB` | SANKRAIL, PANCHLA, Durgapur MC, KANKSA, Bardhaman (M), BARDHAMAN-1 |
| `Police_Sta` | Sankrail, Panchla, New Township, Kanksa, Burdwan PS, BURDWAN SADAR |
| `GP_Ward` | 42 unique GP/Ward names |
| `Brief_Desc` | 194 unique named facility descriptions |
| `Geo_Latitu` / `Geo_Longit` | Full GPS coordinates for all 238 |
| `Report_Dat` | **Survey dates: Aug 2024 – Mar 2025 (single snapshot)** |

**Facility groups used in existing model:**
- `education`: Primary, High, HS School, Professional, UG College
- `health`: PHC, Private, Govt Health Facility
- `transport`: National/State Highway, Bus Stop, Railway Station
- `market`: Fair Price Shop
- `religious_tourism`: Places of Religious/Tourist attraction
- `other`: Burning Ghat, Police Station, Panchayat, ICDS

---

### Roads GIS — `roads_gis.parquet`
**10,345 road segments | 10 columns | CRS: EPSG:32645**

| Field | Values |
|---|---|
| `R_NAME` | Service Road, **NH-19**, NH-19/Durgapur Expressway, NH-116A, NH-16, SH-6 |
| `R_CATG` | 20 categories: Urban Road, Rural Road, District Road, **National Highway**, National Highway/Expressway, Canal Bridge, Road over Bridge, etc. |
| `R_WIDTH` | 2–25 metres |
| `R_TOP_MAT` | Metalled / Unmetalled |
| `adsr_jur` | Durgapur, Bardhaman, Ranihati |

---

### Property GIS — `property_gis.parquet`
**111,497 property polygons | 29 columns | CRS: EPSG:32645**

| Field | Values |
|---|---|
| `BLOCK` | SANKRAIL, PANCHLA, BURDWAN I, BURDWAN II, DURGAPUR FARIDPUR |
| `PS_CODE` / `ps_name` | 5 PS zones |
| `ENG_MOUNAM` | 59 mouza names |
| `mouza_type` | DOO, ROO, RM1, OM1 |
| `LR_RS` | LR (Land Record) / RS (Revisional Survey) |
| `GP` | 15 Gram Panchayat names |
| `CENT_LAT` / `CENT_LONG` | Centroid coordinates for 101K+ plots |
| `Dist_name` | Howrah, Purba Bardhaman, Paschim Bardhaman |
| `plot_no` | 11,887 unique plot numbers |

---

### Model Training Dataset — `model_training_dataset.parquet`
**297,437 rows | 83 columns** — merged + feature-engineered

Key computed spatial features (24.1% null — unmatched transactions):
- `distance_to_nearest_road` (metres)
- `distance_to_nearest_facility` (metres)
- `nearest_road_category` — 15 categories (from `R_CATG`)
- `nearest_road_surface` — Metalled / Unmetalled (from `R_TOP_MAT`)
- `facility_count_500m` — range 0–17
- `facility_count_1km` — range 0–35
- `facility_group_education_count_1km` — 0–15
- `facility_group_health_count_1km` — 0–8
- `facility_group_market_count_1km` — 0–4
- `facility_group_other_count_1km` — 0–8
- `facility_group_recreation_count_1km` — 0–6
- `facility_group_religious_tourism_count_1km` — 0–16
- `facility_group_transport_count_1km` — 0–7
- `nearest_road_width` — from `R_WIDTH` (2–25m)

---

## Critical Data Observations

> [!IMPORTANT]
> **Rich Year Range**: `Deed_Year` spans 1993–2026 with bulk in 2015–2026. The Year x District price matrix shows clear multi-year variation. Sufficient for a 10-year temporal analysis (2015–2024).

> [!WARNING]
> **Single GIS Snapshot (Aug 2024 only)**: Cannot trace "facility built then price rose" causal timeline. Instead, we derive: "How much does proximity to each existing facility type correlate with price levels across years?" This is the Hedonic Pricing Model approach — academically valid.

> [!IMPORTANT]
> **24.1% Missing Spatial Features**: 71,556 transactions have no matched property polygon. Spatial/facility features are null for these. All weightage and HPM analysis uses the 225,881 spatially enriched rows only.

> [!NOTE]
> **`Road_Category` is 100% null** in transaction data. Road type is derived from `nearest_road_category` (GIS join result). Already handled.

> [!NOTE]
> **3 Districts, 57 Mouzas, 5 PS Zones**: Focused geographic scope. Analysis is granular at mouza + PS level, actionable for ADSR offices at Durgapur, Bardhaman, and Ranihati.

---

## System Architecture

```
DATA LAYER (existing parquets + GIS)
  cleaned_transactions.parquet
  facilities_gis.parquet (238 facilities, 22 types)
  roads_gis.parquet (10,345 segments)
  property_gis.parquet (111,497 polygons)
  model_training_dataset.parquet (83 features)
          |
ANALYTICS PIPELINE (new offline batch modules)
  Phase A: price_trend_analysis.py     -> YoY + CAGR + hotspot artifacts
  Phase B: facility_weightage.py       -> SHAP weights + HPM coefficients
  Phase C: future_price_simulator.py   -> simulation logic
          |
ARTIFACTS (data/processed/)
  price_trends_by_area.parquet
  yoy_change_matrix.parquet
  cagr_by_area.parquet
  facility_shap_weights.parquet
  hpm_coefficients.parquet
  decay_params.json
          |
FASTAPI BACKEND (new endpoints added to api.py)
  GET  /price-trends
  GET  /price-trends/hotspots
  GET  /facility-weightages
  POST /simulate-infrastructure
          |
REACT FRONTEND (3 new pages)
  PriceTrends.tsx
  FacilityWeightages.tsx
  InfraSimulator.tsx
```

---

## Phase A — Temporal Price Trend Analysis

### [NEW] `backend/src/price_trend_analysis.py`

**Inputs**: `cleaned_transactions.parquet`

**Grouping** (using actual field names):
```python
GROUP_KEYS = ['property_district_Name', 'Mouza_Name', 'PS_Name', 'ps_code', 'Zone_no']
TIME_COL   = 'Deed_Year'         # Actual deed year — range 2015–2024 for bulk analysis
TARGET     = 'value_per_area'    # Rs/sqft, already standardized
SEGMENT    = 'Flat_or_Land'      # Land vs Flat — split all analysis (price dynamics differ hugely)
```

**Filters applied**:
- `Deed_Year` between 2015 and 2024 (drops sparse 1993, 2005, 2010 outliers)
- `Transaction_Name.str.contains('Sale')` → pure Sale Documents (183K rows out of 297K)
- Min 5 transactions per group-year cell for statistical reliability

**Computations**:
1. **Yearly Median Price** per (District x Mouza x Year x Segment)
   - `median(value_per_area)`, `count`, `median(market_value)`, `median(setforth_value)`
2. **Year-over-Year % Change**
   - `yoy_pct = (price_yr - price_prev) / price_prev * 100`
   - Anomaly flag: `|yoy_pct| > 2 * std(yoy_by_district)`
3. **CAGR** (2015 to 2024): `(P2024/P2015)^(1/9) - 1`
4. **Market vs Circle Rate Gap**: `(market_value - setforth_value)` trend per year — signals undervaluation or speculation
5. **Urban vs Rural breakdown** using `Urban` field (0% null, binary Yes/No)
6. **Land use trend**: Track `Proposed_Land_use_Name` mix shifts per mouza (e.g., Sali → Bastu → Industrial conversions signal development)

**Outputs**:
- `data/processed/price_trends_by_area.parquet`
- `data/processed/yoy_change_matrix.parquet`
- `data/processed/cagr_by_area.parquet`
- `reports/price_trend_summary.json`

---

## Phase B — Facility Weightage Derivation

### [NEW] `backend/src/facility_weightage.py`

**Input**: `model_training_dataset.parquet` where `spatial_features_available == 1` → 225,881 rows

#### B1 — SHAP-Based Contribution per Facility Group

Run SHAP explainer on existing trained model, extract per-year cohort:

```python
FACILITY_FEATURES = [
    'facility_group_education_count_1km',         # 0–15 per property
    'facility_group_health_count_1km',             # 0–8
    'facility_group_market_count_1km',             # 0–4
    'facility_group_other_count_1km',              # 0–8 (includes police, panchayat)
    'facility_group_recreation_count_1km',         # 0–6
    'facility_group_religious_tourism_count_1km',  # 0–16
    'facility_group_transport_count_1km',          # 0–7
    'distance_to_nearest_facility',
    'log_distance_to_nearest_facility',
    'facility_count_500m',
    'facility_count_1km',
]
ROAD_FEATURES = [
    'distance_to_nearest_road',
    'log_distance_to_nearest_road',
    'nearest_road_width',      # R_WIDTH: 2–25m
    'nearest_road_category',   # NH, Expressway, Urban, Rural, District...
    'nearest_road_surface',    # Metalled / Unmetalled
]
```

Per `Deed_Year` cohort slice (2015–2024) → mean |SHAP| per feature → ranked weightage table.

#### B2 — Hedonic Pricing Model (HPM) — Govt-Defensible Regression

OLS with fixed effects (statsmodels):
```
log(value_per_area) =
    β0
  + β1 * facility_group_health_count_1km
  + β2 * facility_group_education_count_1km
  + β3 * facility_group_transport_count_1km
  + β4 * facility_group_market_count_1km
  + β5 * facility_group_religious_tourism_count_1km
  + β6 * facility_group_other_count_1km
  + β7 * log(distance_to_nearest_road)
  + β8 * nearest_road_width
  + β9 * [nearest_road_surface == 'Metalled']
  + β10 * log(Area)
  + β11 * Urban_flag               (from Urban field, 0% null)
  + β12 * [Flat_or_Land == 'Flat']
  + Mouza_FE + Deed_Year_FE        (dummy fixed effects)
```

Run 6 models: 3 districts × 2 segments (Land/Flat).

**Key Output**: `hpm_coefficients.parquet` with columns:
`district, segment, feature, coefficient, std_error, t_stat, p_value, ci_lower, ci_upper`

Interpretation example: if `β1 = 0.08`, adding 1 health facility within 1km is associated with an 8% price premium.

#### B3 — Distance Decay Model

For each `nearest_facility_group`:
- Bin `distance_to_nearest_facility` into 100m intervals up to 3km
- Compute `median(value_per_area)` per bin
- Fit: `price_premium(d) = A * exp(-k * d)`
- Extract `A` (premium at 0m) and `k` (decay rate in 1/metres)

Output: `data/processed/decay_params.json` structured as:
```json
{
  "health": {"A": 0.15, "k": 0.0008, "halflife_m": 866},
  "transport": {"A": 0.22, "k": 0.0005, "halflife_m": 1386},
  ...
}
```

#### B4 — Unified Weightage Table

Combined SHAP mean absolute + HPM beta + decay half-life → final ranked table per facility type.

---

## Phase C — Future Price Simulation Engine

### [NEW] `backend/src/future_price_simulator.py`

**Input request**:
```python
@dataclass
class InfraProject:
    facility_type: str    # Must map to one of 7 facility groups
    latitude: float       # EPSG:4326
    longitude: float      # EPSG:4326
    radius_km: float      # 1, 3, or 5
    project_year: int     # Optional future year for labeling
```

**Simulation steps**:
1. Convert lat/lon (EPSG:4326) → UTM EPSG:32645 (same as all GIS layers)
2. Spatial buffer query on `property_gis.parquet` using `CENT_LAT`/`CENT_LONG` → get affected plot polygons
3. Match affected plots to transactions in `price_trends_by_area.parquet` via `Mouza_Name + PS_Name`
4. Get HPM coefficient for `facility_type` from `hpm_coefficients.parquet`
5. Get decay params from `decay_params.json`
6. For each property: `impact_pct = beta * exp(-k * distance_to_project_m) * 100`
7. `projected_value = current_median_vpa * (1 + impact_pct/100)`
8. Aggregate results by `Mouza_Name + PS_Name + property_district_Name`

**Output schema** (`SimulationSummary`):
```python
{
  "facility_type": "health",
  "project_location": {"lat": 22.57, "lon": 88.23},
  "radius_km": 3,
  "total_plots_in_radius": 4521,
  "total_mouzas_affected": 8,
  "avg_impact_pct": 6.2,
  "mouza_breakdown": [
    {
      "mouza": "Mirjapur", "district": "Howrah", "ps": "Sankrail",
      "plots_count": 412, "avg_distance_m": 820,
      "current_median_vpa": 1480, "projected_median_vpa": 1572,
      "impact_pct": 6.2
    },
    ...
  ]
}
```

---

## New API Endpoints — `backend/src/api.py`

```python
GET  /price-trends
     ?district=Howrah&mouza=Mirjapur&ps_code=9&segment=Land&year_from=2015&year_to=2024

GET  /price-trends/hotspots
     ?top_n=10&segment=Land&district=Howrah

GET  /price-trends/district-summary
     # Returns all 3 districts CAGR + YoY matrix

GET  /facility-weightages
     ?district=Howrah&segment=Land

POST /simulate-infrastructure
     Body: {"facility_type": "health", "lat": 22.57, "lon": 88.23, "radius_km": 3}
```

---

## New Frontend Pages

### [NEW] `frontend/src/pages/PriceTrends.tsx`
- **Cascading filters**: District (3) → PS Name (5) → Mouza (57) → Flat/Land toggle → Year range slider (2015–2024)
- **Line chart** (Recharts): Median `value_per_area` (Rs/sqft) by `Deed_Year`, vs district average
- **YoY bar chart**: Green/red bars for % change per year; anomaly year highlighted
- **CAGR metric card**: Large badge showing compound growth since 2015
- **Market vs Circle Rate trend**: Dual-line chart of `market_value` vs `setforth_value` over years
- **Land use shift chart**: Stacked bar of `Nature_Land_use_Name` mix per year (shows Sali→Bastu→Industrial conversion trends)
- **Leaflet mouza choropleth**: 57 mouzas colored by CAGR (green=high growth, red=decline)

### [NEW] `frontend/src/pages/FacilityWeightages.tsx`
- **Top-level bar chart**: 7 facility groups ranked by combined SHAP + HPM score
- **Road impact section**: Price premium by `nearest_road_category` (NH vs Rural vs Urban) and `nearest_road_surface` (Metalled +X% vs Unmetalled)
- **Distance decay curves**: Line charts for each facility group showing price vs. distance
- **HPM regression table**: Beta, std error, p-value per feature per district; significance highlighted
- **Facility type drill-down**: Cards for each of 22 `Facility_T` values with associated median price in area
- **Year trend of weightages**: How each facility's SHAP contribution changed 2015→2024
- **Plain-language methodology**: Collapsible section explaining SHAP + HPM for non-technical govt stakeholders

### [NEW] `frontend/src/pages/InfraSimulator.tsx`
- **Project setup panel**: Facility type picker (icons for hospital, school, highway, factory, etc.) + Leaflet pin drop + radius slider (1/3/5 km)
- **Live impact map**: Leaflet choropleth updating on submit; mouzas colored by predicted % price change; circle overlay showing project radius
- **Impact summary cards**: Total plots affected, avg price impact %, top 3 mouzas, estimated Rs gain per sqft
- **Detailed mouza table**: Mouza | District | PS | Plots | Distance | Current Rs/sqft | Projected Rs/sqft | Change %
- **Calibration context box**: "This model is calibrated on 297,437 deed registrations, 238 ground-surveyed facilities in 3 WB districts (2015–2024)"
- **Export button**: Download simulation report as Excel/PDF

---

## Modifications to Existing Files

### [MODIFY] `backend/src/api.py`
- Add 4 new GET/POST endpoints listed above
- Add `Any` import (missing from existing file — line 195 uses it without import)

### [MODIFY] `backend/src/services/` — 2 new service files
- `trend_service.py`: Reads price trend parquet artifacts
- `simulation_service.py`: Runs simulation engine with result caching

### [MODIFY] `frontend/src/App.tsx`
- Add 3 new nav items:
  - `['/price-trends', 'Price Trend Analysis']`
  - `['/facility-weightages', 'Infrastructure Weightages']`
  - `['/infra-simulator', 'Future Price Simulator']`
- Import and add `<Route>` entries for all 3 new pages

### [NEW] Run scripts
- `backend/src/run_phase_11_price_trends.py`
- `backend/src/run_phase_12_facility_weightages.py`

---

## Data Caveats for Govt Presentation

| Caveat | Impact | Mitigation |
|---|---|---|
| Single GIS snapshot (Aug 2024) | Cannot trace "facility added → price rose" over time | Frame as cross-sectional correlation (Hedonic model); standard in govt valuation studies |
| 24.1% missing spatial match | 71,556 transactions excluded from spatial analysis | Report sample size: n=225,881 with spatial features; still statistically robust |
| 3 districts only | Cannot generalize to all WB | Scope clearly stated; designed to expand with more data |
| `Road_Category` 100% null | Ignored from transaction data | Using `nearest_road_category` from GIS (15 categories) |
| Correlation not causation | Policy risk if misinterpreted | Mandatory disclaimer on every output page and PDF export |

---

## Phased Delivery

| Phase | Deliverable | Est. Time |
|---|---|---|
| **1** | `price_trend_analysis.py` + run script + parquet artifacts + `/price-trends` API + `PriceTrends.tsx` | 3 days |
| **2** | `facility_weightage.py` + SHAP + HPM + decay fitting + `/facility-weightages` API + `FacilityWeightages.tsx` | 4 days |
| **3** | `future_price_simulator.py` + `/simulate-infrastructure` API + `InfraSimulator.tsx` | 3 days |
| **4** | Export, caching, edge cases, integration testing | 2 days |

**Total: ~12 working days**

---

*All field names, value ranges, null rates, and row counts in this plan are verified from direct inspection of the actual parquet and GIS files at `/home/pulkitv52/valuation_poc/data/` using the `valuation-poc` conda environment.*
