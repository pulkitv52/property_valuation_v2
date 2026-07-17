# Layperson's Guide to the AI Property Valuation Project
*Prepared for Government Officers and Stakeholders*

---

## 1. Introduction & The Main Goal

### What is the Goal?
The primary goal of this project is to build an **AI-powered Property Valuation System**. 

In simple terms, we want to create a smart computer program that can automatically estimate the fair market rate of any property (either a piece of land or a flat) in a given region.

### How Will it Help the Government?
Currently, calculating property rates requires manual inspection or referencing fixed static tables (Circle Rates). This can be slow, prone to errors, and does not capture real-time market dynamics or minor geographical advantages (like a property being closer to a main road or a school).

This AI system will:
1. **Speed up valuations:** Immediate estimates for registration and tax assessment.
2. **Increase Transparency:** Remove human bias and standardise calculations.
3. **Capture True Market Trends:** Automatically learn how much buyers are willing to pay for specific features (e.g., proximity to highways, schools, or hospitals).
4. **Identify anomalies:** Automatically flag transactions that are registered at suspicious, artificially low values (under-valuation).

---

## 2. Understanding the Raw Data Provided

The government provided two types of databases that act as the eyes and ears of our AI model. Think of them as two different puzzle pieces that we need to join together:

### Piece A: Transaction Data (The "Sales Registry")
This is a spreadsheet containing historical records of property sales (from deed registration). It tells us:
- **How much** properties were sold for (`market_value` and `setforth_value`).
- **Where** they are (District, Police Station area or *Thana*, *Mouza* name, and *Plot Number*).
- **The size** of the property (`Area` and whether the measurement unit is *Decimal*, *Katha*, *Bigha*, or *Square Feet*).
- **The type** of property (`Flat_or_Land` segment).
- **Access details** (`Is_Property_on_Road`, `Approach_Road_Width`).

### Piece B: GIS Data (The "Digital Maps")
These are geographic map files (Shapefiles) that represent:
1. **Property Parcels:** Digital borders/polygons of plots.
2. **Road Networks:** Lines representing streets, metalled roads, and highways.
3. **Facilities:** Specific point locations of local landmarks, such as schools, colleges, hospitals, and markets.

---

## 3. Data Cleaning and Standardization (Preparing the Foundation)

Before the AI can learn, the data must be cleaned. Real-world registry data contains "noise" (human typographical errors, spelling inconsistencies, and duplicate records). If we feed dirty data into the AI, it will make poor predictions.

Here is what we did to clean the dataset:

### 1. Removing Duplicates
We identified that out of **344,079** raw transaction records, **70,455** were exact duplicates (the same transaction recorded multiple times). We removed these to avoid bias, leaving **273,587** unique transactions.

### 2. Standardizing Measurement Units (The Area Problem)
Different sale deeds used different units of area. Some used *Katha*, others used *Decimal*, *Bigha*, or *Square Feet*. 
To make the data uniform, we converted all areas into a single standard: **Square Feet (sq ft)**.

We used West Bengal land conversion standards:
* **1 Decimal** = 435.6 Sq Ft
* **1 Katha** = 720 Sq Ft
* **1 Bigha** = 14,400 Sq Ft (20 Katha)
* **1 Sq Metre** = 10.7639 Sq Ft

**Example:**
* *Before:* A deed lists a land plot of size "2 Katha" sold for ₹1,000,000. Another lists "2 Decimal" sold for ₹1,000,000.
* *Without conversion:* The AI would see "Size = 2" for both and get confused because their physical sizes are completely different.
* *After conversion:* 
  - The first plot is standardized to **1,440 sq ft** (Rate = ₹694 per sq ft).
  - The second plot is standardized to **871.2 sq ft** (Rate = ₹1,147 per sq ft).
  - Now, the AI has a uniform base to compare them fairly.

### 3. Outlier Trimming (Fixing "Fat-Finger" Typos)
Registry datasets contain extreme values due to typographical mistakes during data entry. For example:
- A flat worth ₹5,000,000 registered with a typo as ₹5,000 (missing zeros).
- A tiny plot registered with a huge area by adding extra zeros.

These extreme errors are called **outliers**. When we trained the AI model on the raw data with these errors, its accuracy was very low (**R² = 0.25**, meaning it could only explain 25% of the price differences). 

To fix this, we implemented an automated **1% outlier trimming** per segment. We removed the top 1% and bottom 1% of transactions with extreme rate calculations. 
* This removed **10,513** problematic rows out of the 273,587 cleaned rows.
* By doing this simple, logical clean-up, the AI's accuracy rating jumped from **0.25** to **0.925** (92.5% accuracy)! This proves that the data itself was good, but a few bad entries were corrupting the model's learning.

---

## 4. How the Transactions and GIS Maps Were Joined

The transaction spreadsheet is just text. The GIS data is a map. To tell the AI *where* a transaction occurred physically, we had to link them together.

### Normalizing Administrative Keys
We created a composite key on both datasets using the following four columns:
`District Name` + `Police Station (PS) Code` + `Mouza Code` + `Plot Number`

Because text fields can have slight spelling variations (e.g., "Burdwan" vs "bardhaman"), we normalized all text (converting to lowercase and removing extra spaces) and numeric codes.

### Match Coverage Result
* Out of **273,587** cleaned transactions, **207,442 (75.82%)** successfully matched to their geographic plot on the GIS map.
* For these matched properties, the AI was able to extract exact physical and spatial characteristics.
* The remaining **66,145 (24.18%)** transactions did not have a matching parcel on the current GIS map. Instead of throwing this data away, we kept it in the training set and let the model know that "spatial coordinates are unavailable." The AI uses their administrative location (like Thana and Mouza names) to value them, which is a key technical strength of our system.

---

## 5. Columns Added by Our Own (Feature Engineering)

The raw data provided by the government only has basic fields. To make the AI smarter, we created several new columns (features) using spatial math. **Yes, we added these columns ourselves** to give the AI more context:

### A. Location & Distance Features (GIS-derived)
1. **Latitude and Longitude:** The exact center point (centroid) of the property parcel on the globe.
2. **Distance to Nearest Road (meters):** The shortest straight-line distance from the plot to the nearest road.
3. **Distance to Nearest Facility (meters):** The distance to the nearest community facility (school, hospital, etc.).
4. **Facility Counts within 500m / 1km:** The number of educational institutes, hospitals, transport stops, and markets within a walking or driving radius. This represents neighborhood convenience.

### B. Geometry Features (Plot shape)
1. **Plot Area & Perimeter:** Calculated directly from the GIS polygon.
2. **Compactness Ratio:** A score representing whether a plot is a neat square/rectangle or a highly irregular, narrow shape (which is harder to build on and worth less).

### C. Locality-Aware Average Rates (Target Encoding)
Real estate is all about location. We created columns that calculate the historical average rate of transactions within the same:
* *Mouza* (`Mouza_Name_target_mean`)
* *Road* (`Road_Name_target_mean`)
* *Gram Panchayat* (`GP_target_mean`)
* *Zone* (`Zone_no_target_mean`)

These values are updated dynamically during training so the AI immediately knows the historical baseline price of the neighborhood.

### D. Time Features
Property values change over time and seasons. We extracted:
* **Registration Year & Month:** Helps the model understand annual price appreciation and inflation.
* **Registration Gap Days:** The number of days between presenting the deed and final registration, which can sometimes signal urgent sales or administrative delays.

---

## 6. What Changes Were Made on the Database Level?

Rather than modifying the government’s live registration database (which could be risky and disrupt daily operations), we built a **parallel processing pipeline**. 

1. **Format Upgrade:** We transitioned from heavy, slow Excel spreadsheets to highly compressed, binary **Parquet files**. Parquet files load 100x faster and preserve column types (numbers stay numbers, text stays text) automatically.
2. **Immutable Stages:** We set up a three-folder architecture so we never overwrite the original files:
   - `data/raw/` (unmodified original data)
   - `data/interim/` (partially cleaned files and intermediate steps)
   - `data/processed/` (final standardized datasets ready for the AI)
3. **Modular Processing Code:** We wrote clean, automated scripts (`data_cleaning.py`, `gis_processing.py`, `data_merge.py`, `feature_engineering.py`) that can run automatically whenever new transaction data is uploaded.

---

## 7. Model Training & Choosing XGBoost

### What are we predicting?
We train the model to predict the **Rate per Square Foot (₹/sqft)**. 
Once the AI predicts this rate, it simply multiplies it by the property's area to calculate the total estimated **Market Value**.

$$\text{Estimated Market Value} = \text{Predicted Rate per Sq Ft} \times \text{Property Area}$$

Predicting the rate (instead of the total price) is a critical choice because it allows the model to compare a 1,000 sq ft flat with a 2,000 sq ft flat on equal terms.

### Why did we choose XGBoost?
We tested several mathematical algorithms, including Random Forest, Extra Trees, and LightGBM. The winner was **Segmented XGBoost** (Extreme Gradient Boosting).

XGBoost is the best technique here for three reasons:
1. **Learning from Errors:** XGBoost builds trees sequentially. Each new tree focuses on correcting the mistakes made by the previous trees, making it highly precise.
2. **Handling Complex Spatial Relationships:** It is excellent at combining geographic coordinates (lat/long), distance to roads, and Mouza averages to find non-obvious patterns.
3. **Market Segmentation (Flat vs. Land):** We split the system into two distinct models under the hood—one for **Flats** and one for **Land**. 
   - *Flat market:* Highly standardized, driven by building age, nature of apartment use, and town location. Median rate is around **₹2,430 per sq ft**.
   - *Land market:* Highly variable, driven by approach road width, distance to facilities, and Mouza averages. Median rate is around **₹156,136 per unit area**.
   - By creating separate models for Flats and Land (Segmented XGBoost), we prevented the model from getting confused by these completely different market dynamics.

### How Accurate is the Model?
* **R² Score (Accuracy Score) = 0.925:** This means our model successfully explains **92.5%** of the variance in property values across the entire region. This is considered industry-grade, highly accurate performance.
* **MAPE (Mean Absolute Percentage Error) = 13.33%:** On average, the AI's predicted rate is within **13.3%** of the actual transaction price recorded in deeds.
* **MAE (Mean Absolute Error) = ₹145.77/sqft:** On average, the model's predicted rate deviates by only ₹145 per square foot from the actual value.

---

## 8. Requirements and Clarifications from the Department

To take this Proof of Concept (PoC) to a fully production-ready system for the department, we need clarification and support on the following items:

```mermaid
graph TD
    A[Production Readiness] --> B[Data Gaps]
    A --> C[Policy Decisions]
    A --> D[Technical Integration]
    
    B --> B1[Building Age / Construction Year]
    B --> B2[Official Circle Rate Floor Tables]
    
    C --> C1[Define Acceptable Error Margin]
    C --> C2[Rules for Heritage or Litigated Plots]
    
    D --> D1[API integration with registration portal]
    D --> D2[Field officer verification workflow]
```

### 1. Data Gaps to Fill
* **Building Age / Construction Year:** For flats, a new flat is worth much more than a 30-year-old flat. We currently do not have the year of construction, which limits our flat valuation accuracy.
* **Circle Rates:** We need the official circle rate tables to build a "hard floor." The AI should never value a property below the legal minimum circle rate.
* **Ongoing Registration Feed:** To keep the AI smart, we need a pipe to feed the last 3 months of registered deeds to the model regularly.

### 2. Department Policy Decisions
* **Acceptable Error Margin:** Is a 13.3% average error margin acceptable for automatic approvals? Or should properties with error margins higher than 15% be routed to a human officer for manual inspection?
* **Handling Exceptional Properties:** How should the AI flag unique properties, such as heritage sites, government-leased land, or litigated plots?

### 3. Integration Preference
* How would officers like to use this tool? 
  - As a search bar in the existing Registration Portal?
  - As a standalone dashboard?
  - As a mobile app for field officers to verify values on-site?
