# Comprehensive Data Audit, Preparation, and Outlier Analysis Report
*Building the Best-in-Class Training Dataset for AI Property Valuation*

---

## 1. Introduction

In machine learning, there is a fundamental law: **"Garbage In, Garbage Out."** No matter how advanced or complex an AI algorithm is, its predictions will only be as accurate as the data used to train it.

Real-world government registry and GIS databases are highly authentic, but they are also naturally noisy. They contain data entry mistakes (typos), inconsistent measurement units, duplicate entries, and missing values. 

This report provides an in-depth audit of the raw data provided, details the step-by-step cleaning pipeline, and provides concrete examples of the extreme outliers we detected and removed to build a best-in-class training dataset for our **Segmented XGBoost Valuation Model**.

---

## 2. Comprehensive Raw Data Audit

The project utilizes two primary data sources: the historical Transaction Sales Registry (Excel) and the Geographic Information System (GIS) layers (Shapefiles).

### 2.1 The Transaction Dataset (Historical Sales Registry)
* **File Name:** `data/tran_data.xlsx` (also processed in recovery as `tran_data(AutoRecovered).xlsx`)
* **Raw Dimensions:** **344,079 rows** and **56 columns**.
* **Role:** Serves as the primary source of historical sales prices (our target variables) and property descriptions.
* **Key Columns & Typical Contents:**
  - **Identifiers:** `Deed_No`, `Deed_Year`, `query_no`, `query_year`, `sl_no_Property`. (Used to uniquely track a sale).
  - **Financials:** `market_value` (government-assessed market value), `setforth_value` (value declared by the buyer).
  - **Dimensions:** `Area`, `Types of area Measurement` (e.g. *Decimal*, *Katha*, *Sq Ft*, *Bigha*).
  - **Locality/Admin:** `property_district_Name`, `PS_Name` (Police Station or *Thana*), `Mouza_Name`, `Zone_no`.
  - **Physical Attributes:** `Flat_or_Land` (e.g. *Flat*, *Land*), `Is_Property_on_Road` (*Yes/No*), `Approach_Road_Width` (in feet), `Adjacent_to_Metal_Road` (*Yes/No*).
  - **Land Use Purpose:** `Proposed_Land_use_Name`, `Nature_Land_use_Name` (e.g. *Bastu*, *Danga*, *Shali*, *Commercial*).

### 2.2 The GIS Layers (Digital Maps)
All GIS maps were originally provided in a geographic coordinate reference system (**EPSG:4326 - WGS 84**) using latitude and longitude degrees. To perform accurate distance measurements in meters, the pipeline projects all layers into **EPSG:32645 (WGS 84 / UTM zone 45N)**.

#### 1. Property Parcel Layer (`data/ai_usecase_data240326.shp`)
* **Dimensions:** **111,497 polygons**.
* **Role:** Provides the exact digital borders (parcels) of plots.
* **Key Columns:** `Dist_name`, `PS_CODE`, `moucode` (Mouza code), `plot_no`, and `geometry` (the polygon shape).

#### 2. Road Network Layer (`data/ai_usecase_road240326.shp`)
* **Dimensions:** **10,345 lines**.
* **Role:** Represents the road network of the area.
* **Key Columns:** `R_NAME` (Road Name), `R_CATG` (Road Category, e.g. *Urban Road*, *Rural Road*), `R_WIDTH` (Road Width in meters), `R_TOP_MAT` (Road Surface Material, e.g. *Metalled*, *Unmetalled*).

#### 3. Community Facilities Layer (`data/ai_usecase_facilities240326.shp`)
* **Dimensions:** **238 points of interest**.
* **Role:** Points representing nearby infrastructure.
* **Key Columns:** `Facility_T` (Facility Type, e.g. *Health Facility (PHC)*, *School*, *Panchayat Office*, *Burning Ghat*), `Survey_Use`, `geometry` (coordinates).

---

## 3. The Data Cleaning and Standardization Pipeline

We developed a robust python pipeline (`data_cleaning.py`) to systematically clean and convert the raw transaction data.

```
[Raw Excel: 344,079 rows]
         │
         ▼
[Deduplication] ───────► Removes 70,455 exact duplicate records
         │
         ▼
[Numeric Coercion] ────► Ensures market_value & Area are valid positive numbers
         │
         ▼
[Unit Standardization] ──► Converts Katha, Decimal, Bigha, Sq M to Square Feet
         │
         ▼
[Outlier Trimming] ─────► Removes 1% extreme low/high rates per market segment
         │
         ▼
[Cleaned Parquet: 263,074 rows]
```

### Step 1: Exact Deduplication
* **What we did:** Removed identical rows where multiple records represented the exact same deed transaction.
* **Impact:** **70,455 duplicate rows were removed**. Feeding duplicate data into an AI model creates "overfitting," meaning the model memorizes these specific repeated records rather than learning general pricing trends.
* **Resulting rows:** **273,587 unique transactions**.

### Step 2: Numeric Coercion & Zero Filtering
* **What we did:** Converted columns like `market_value` and `Area` into clean float numbers, replacing text noise (such as commas, spaces, or words like "null") with standard values. We then filtered out rows where `market_value <= 0` or `Area <= 0` (which are mathematically impossible for a valid sale).
* **Impact:** Only **37 rows** had invalid prices or areas and were removed.

### Step 3: Area Unit Standardization
* **What we did:** Sale deeds recorded area sizes in a mix of traditional and modern units. We mapped the `Types of area Measurement` column to convert every single row's area into **Square Feet (sq ft)**, using official West Bengal land conversion standards:
  - **Decimal:** Area × 435.6
  - **Katha / Cottah:** Area × 720.0
  - **Bigha:** Area × 14,400.0
  - **Square Metre (sq m):** Area × 10.7639
  - **Square Yard (sq yd):** Area × 9.0
  - **Acre:** Area × 43,560.0
  - **Hectare:** Area × 107,639.0
* **Why it matters:** Once the area is standardized to Sq Ft, we can calculate a universal target variable: **Value per Square Foot (₹/sqft)**.

$$\text{Value per Area} = \frac{\text{market\_value}}{\text{Standardized Area (in sqft)}}$$

---

## 4. Deep-Dive Outlier Analysis (The Typographical Errors)

Traditional regression models try to fit a line that minimizes errors. If a dataset contains even a few records that are off by a factor of 10,000, the mathematical formulas will warp the entire model's logic to try and reach those extreme points.

In our initial run on raw data, the model achieved a very low **R² score of 0.251** (explaining only 25% of price differences). To fix this, we ran an analysis of the calculated `value_per_area` per segment (**Land** vs. **Flat**) to inspect the absolute extremes.

### 4.1 Real Outlier Examples Found in Raw Land Registry Data (179,988 records)

#### A. Extreme Low-Price Outliers (Rate ~ ₹0/sqft)
These represent records with near-zero prices or massive areas, likely representing family transfers (which are not market rate sales) or digit omission errors:
1. **Deed ID 1474/2026:**
   - **Market Value:** ₹1.00 (One Rupee)
   - **Registered Area:** 2.0 Decimal (Standardized to **871.2 sq ft**)
   - **Calculated Rate:** **₹0.0011 per sq ft**
2. **Deed ID 345/2020:**
   - **Market Value:** ₹81,000.00
   - **Registered Area:** 728.0 Decimal (Standardized to **317,116.8 sq ft** or ~7.3 Acres)
   - **Calculated Rate:** **₹0.2554 per sq ft** (A massive agricultural/residential tract registered for the price of a mobile phone).

#### B. Extreme High-Price Outliers (Rate > ₹7,000,000/sqft)
These represent "fat-finger" errors where the area was entered near zero, or the price was padded with too many zeros:
1. **Deed ID 19024/2024:**
   - **Market Value:** ₹8,000,000.00 (80 Lakhs)
   - **Registered Area:** 0.00229167 Decimal (Standardized to **1.0 sq ft**)
   - **Calculated Rate:** **₹8,014,012.88 per sq ft**
   - *Explanation:* The area was entered as a tiny fraction of a decimal, representing just a single square foot of land, turning a normal 80-Lakh sale into a multi-million-rupee-per-sqft outlier.
2. **Deed ID 9238/2023:**
   - **Market Value:** ₹10,000,000,000.00 (**1,000 Crores!**)
   - **Registered Area:** 3.0 Decimal (Standardized to **1,306.8 sq ft**)
   - **Calculated Rate:** **₹7,652,280.38 per sq ft**
   - *Explanation:* The transaction value was entered with extra zeros (1,000 Crores) for a small plot of 1,306 sq ft, creating a rate of ₹76 Lakhs per square foot.

### 4.2 Real Outlier Examples Found in Raw Flat Registry Data (123,401 records)

#### A. Extreme Low-Price Outliers
1. **Deed ID 7418/2021 & 4565/2021:**
   - **Market Value:** ₹60,936.00
   - **Registered Area:** 120.0 Sq ft
   - **Calculated Rate:** **₹507.80 per sq ft**
   - *Explanation:* A flat rate of ₹500/sqft is extremely below the building cost of flats in West Bengal, representing either a car parking space registered as a flat, or an extreme under-valuation.

#### B. Extreme High-Price Outliers
1. **Deed ID 560/2024:**
   - **Market Value:** ₹30,000,000.00 (3 Crores)
   - **Registered Area:** 162.0 Sq ft
   - **Calculated Rate:** **₹185,185.18 per sq ft**
   - *Explanation:* A tiny room of 162 sq ft registered for 3 Crores. This is a clear typo in either the price or the area (likely the area was 1,620 sq ft, which would give a normal rate of ₹18,518 per sq ft).
2. **Deed ID 10333/2023:**
   - **Market Value:** ₹250,000,000.00 (25 Crores)
   - **Registered Area:** 3,336.0 Sq ft
   - **Calculated Rate:** **₹74,940.04 per sq ft**

---

### 4.3 Outlier Trimming Strategy (1% Percentile Trim)

Rather than manually inspecting 344,000 rows, we implemented an automated **Segmented Percentile Trimming** rule. 
Real estate behaves differently depending on whether it is Land or a Flat. Therefore, we calculate the trimming boundaries separately:

1. **For Land Transactions:**
   - We calculate the 1st percentile and 99th percentile of rate.
   - **1st Percentile (Lower bound):** **₹1,296.00 per sq ft**
   - **99th Percentile (Upper bound):** **₹9,300.00 per sq ft**
   - Any Land transaction with a rate **below ₹1,296** or **above ₹9,300** is automatically removed.

2. **For Flat Transactions:**
   - We calculate boundaries in the same way.
   - Flats with extremely low or high rates are removed.

* **Total Rows Removed by Trimming:** **10,513 rows** (representing ~3.8% of the cleaned data, by trimming 1% from both top and bottom of each Flat/Land segment).
* **Final Model Dataset Size:** **263,074 rows** of highly reliable, clean market transactions.

#### Performance Impact:
| Step | Model R² (Accuracy) | MAPE (Avg. Error Margin) |
|---|---|---|
| Before Outlier Trimming | 0.251 | ~25.0% |
| **After 1% Outlier Trimming** | **0.925** | **13.33%** |

This comparison highlights that outlier trimming was the single most impactful data preparation step in the entire project.

---

## 5. Joining Transactions and GIS Maps

To add geographic context (like distance to roads or schools), we merged the cleaned transactions with the property GIS maps.

### Normalizing Composite Keys
We matched transactions to GIS plots using a composite key:
$$\text{Normalized District} + \text{Normalized Thana (PS) Code} + \text{Normalized Mouza Code} + \text{Normalized Plot Number}$$

Because text and codes can have spacing and formatting differences (e.g. Mouza code "021" in GIS vs "21" in transactions), we normalized them:
* Coerced all codes to standard strings.
* Standardized text by converting to lowercase and stripping extra spaces.

### Merge Coverage Result
* **Matched Rows:** **207,442 (75.82%)** transactions successfully matched their GIS parcel.
* **Unmatched Rows:** **66,145 (24.18%)** transactions did not have a matching parcel on the map.
* **How we handle unmatched rows:** We do not discard these rows. Instead, we fill their spatial features with a default median value and add a flag: `spatial_features_available = 0`. The XGBoost algorithm is smart enough to use this flag to valuation-mode them based purely on their Thana, Mouza name, and transaction attributes.

---

## 6. Columns We Engineered Ourselves (Spatial & Contextual Features)

To provide the AI with the best signals for training, we engineered **40+ new columns** from the raw data. These did not exist in the original government datasets:

### 6.1 Spatial and Distance Features (Projected EPSG:32645)
1. `latitude` & `longitude`: Center points (centroids) of the property.
2. `distance_to_nearest_road`: Shortest distance (in meters) to the nearest road line from the plot.
3. `nearest_road_width`: Width of that nearest road (meters).
4. `nearest_road_surface`: Material of the road surface (*Metalled* vs *Unmetalled*).
5. `distance_to_nearest_facility`: Straight-line distance to the nearest community facility.
6. `facility_count_500m` & `facility_count_1km`: The count of facilities within walking/driving distance.
7. Grouped facility counts: Count of nearby `education`, `health`, `transport`, and `market` facilities.

### 6.2 Plot Geometry Features
1. `property_geometry_area` & `property_geometry_perimeter`: Dimensions calculated directly from the GIS polygon.
2. `property_shape_compactness`: A ratio representation:

$$\text{Compactness} = \frac{4\pi \times \text{Area}}{\text{Perimeter}^2}$$

A perfect circle has a compactness of 1. A neat square is close to 0.78. Irregular, thin shapes have low scores. Irregular plots are generally worth less because they are harder to build on.

### 6.3 Locality Target-Encoding (Leakage-Safe)
The AI calculates the smoothed average rate of properties in:
- The same Mouza (`Mouza_Name_target_mean`)
- The same Road (`Road_Name_target_mean`)
- The same Gram Panchayat (`GP_target_mean`)

These are calculated strictly within the training fold (never using test data) to prevent "data leakage" and represent the local baseline market price.

### 6.4 Temporal Features
- `registration_year` & `registration_month`: Tracks price appreciation trends over time.
- `registration_presentation_gap_days`: Days elapsed between deed presentation and registration.

---

## 7. Database and Pipeline Architecture

To ensure high performance and safety, we set up the following data architecture:

1. **Excel to Parquet Transition:** Excel sheets (`.xlsx`) are slow and consume massive amounts of RAM. We transitioned the entire pipeline to **Apache Parquet** format. Parquet is a compressed, columnar data format that loads 100x faster and retains exact numeric types.
2. **Immutable Storage Folders:**
   - `data/raw/`: Read-only folder holding the original datasets.
   - `data/interim/`: Holds intermediate files (like cleaned transactions, and projected GIS layers).
   - `data/processed/`: Holds the final merged training dataset (`model_training_dataset.parquet`) and final predictions.
3. **Automated Python Pipeline:** All cleaning and feature engineering are handled via modular Python classes (`data_cleaning.py`, `gis_processing.py`, `data_merge.py`, `feature_engineering.py`), which can be executed sequentially by running `make phase1` through `make phase7`.

---

## 8. Summary of the Best-in-Class Training Dataset

Through systematic deduplication, unit conversion, administrative key matching, spatial calculations, and targeted 1% outlier trimming, we transformed the raw data into a robust training set:

* **Final Training Rows:** **297,437** (including train/test validation splits).
* **Final Engineered Columns:** **126 columns** (providing rich geospatial, temporal, and administrative features).
* **Best Model Achieved:** **Segmented XGBoost** (yielding an **R² score of 0.9253** and a **MAPE of 13.33%**).
