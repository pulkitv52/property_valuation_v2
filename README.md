# AI Property Valuation PoC

This repository is a proof of concept for **property valuation using ML + GIS**.

It helps you:
- predict property value from transaction and spatial data
- create valuation zones
- explain the drivers behind price predictions
- compare predictions with reference transaction datasets

The project is structured so the **data and modeling pipeline comes first**, then the API and frontend dashboard.

## Who This README Is For

If you are opening this project for the first time and want to get it running without digging through the code, start here.

This guide shows you:
- what you need to install
- how to create the environment files
- where to place the input data
- how to run the backend and frontend
- when you do and do not need to run all pipeline phases

## Project Structure

```text
backend/        Python application code, API layer, phase runners, scripts
frontend/       Vite + React dashboard
data/           Raw, interim, and processed datasets
models/         Trained model artifacts
reports/        Metrics, EDA, explainability, and zone outputs
notebooks/      Exploration notebooks
logs/           Runtime logs
plans/          Planning documents
```

Important files:
- `README.md` - setup and run instructions
- `AGENTS.md` - project rules and execution order
- `use_case_1_property_valuation_implementation_plan.md` - implementation sequence
- `Makefile` - shortcut commands for running services and pipeline phases
- `.env.example` - root environment template
- `backend/.env.example` - backend environment template
- `frontend/.env.example` - frontend environment template
- `environment.yml` - Conda environment definition

## Recommended Environment

This repo works best in **WSL or Linux/macOS** because the helper scripts and `Makefile` use Bash.

Recommended setup:
- Python `3.12`
- Conda or Miniconda
- Node.js `18+`
- npm `9+`
- Git

If you are on Windows, the easiest path is:
1. use **WSL Ubuntu**
2. clone the repo inside WSL
3. run all commands from the WSL terminal

## Step 1: Clone The Repository

```bash
git clone <your-repo-url>
cd valuation_poc
```

## Step 2: Create The Python Environment

### Option A: Use Conda (recommended)

```bash
conda env create -f environment.yml
conda activate valuation-poc
```

### Option B: Use pip in a virtual environment

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

## Step 3: Install Frontend Dependencies

```bash
cd frontend
npm install
cd ..
```

## Step 4: Create Environment Files

Create these files from the examples:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Root and Backend Environment Variables

These files contain paths and runtime settings such as:
- `RAW_DATA_DIR=data`
- `INTERIM_DATA_DIR=data/interim`
- `PROCESSED_DATA_DIR=data/processed`
- `REPORTS_DIR=reports`
- `MODELS_DIR=models`
- `LOGS_DIR=logs`
- `TRANSACTION_FILE=tran_data.xlsx`
- `PROPERTY_SHAPEFILE=ai_usecase_data240326.shp`
- `ROAD_SHAPEFILE=ai_usecase_road240326.shp`
- `FACILITY_SHAPEFILE=ai_usecase_facilities240326.shp`
- `API_HOST=127.0.0.1`
- `API_PORT=8000`

### Frontend Environment Variables

The frontend uses:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

## Step 5: Add The Input Data

This repo does **not** normally commit raw datasets. Place your source files in the `data/` directory.

Based on the current config, the project expects files like:
- `data/tran_data.xlsx`
- `data/ai_usecase_data240326.shp`
- `data/ai_usecase_road240326.shp`
- `data/ai_usecase_facilities240326.shp`

If your filenames are different, update `.env` and `backend/.env` so they match your actual files.

## Choose Your Path

After setup, you have two common ways to use this repo.

### Option 1: Run The App Only

Choose this if you want to:
- start the API and dashboard
- explore the UI
- test the endpoints
- review the project without rebuilding the entire ML pipeline

For this path, you **do not need to run all phases** unless the required trained models or processed outputs are missing.

Run the backend:

```bash
make api
```

Run the frontend in a second terminal:

```bash
make frontend
```

Or start both in the background:

```bash
make start
```

App URLs:
- Backend API: `http://127.0.0.1:8000`
- Frontend: `http://127.0.0.1:5173`

### Option 2: Reproduce The Full ML/GIS Pipeline

Choose this if you want to:
- rebuild the pipeline from raw data
- regenerate processed datasets
- retrain models
- recreate reports, explainability outputs, and zones
- validate the project end to end

For this path, run the phases in order:

```bash
make phase1
make phase2
make phase3
make phase4
make phase5
make phase6
make phase7
make phase8
make phase9
make phase10
```

## What Each Type Of User Needs

### Beginner / Reviewer / Tester

Usually enough to:
1. clone the repo
2. create env files
3. install dependencies
4. ensure required artifacts or data are available
5. run backend and frontend

### Developer / ML Engineer

Usually needs to:
1. clone the repo
2. set up the environment
3. place raw data in `data/`
4. run one or more phases
5. retrain or regenerate outputs as needed

## Run The Backend API

### Simple command

```bash
conda activate valuation-poc
uvicorn backend.src.api:app --reload --host 127.0.0.1 --port 8000
```

### Using Makefile

```bash
make api
```

## Run The Frontend Dashboard

In a new terminal:

```bash
cd frontend
npm run dev
```

Or from the repo root:

```bash
make frontend
```

## Running Both Services

You can also use the `Makefile` helpers.

Foreground:

```bash
make api
make frontend
```

Background:

```bash
make start
```

Stop background services:

```bash
make stop
```

Restart both:

```bash
make restart
```

## Common Make Commands

```bash
make help
make api
make api-start
make api-stop
make frontend
make frontend-start
make frontend-stop
make frontend-build
make smoke
make phase1
make phase2
make phase3
make phase4
make phase5
make phase6
make phase7
make phase8
make phase9
make phase10
make eda
```

## Pipeline Phase Order

Follow this order for the project workflow:

1. Data understanding
2. Data cleaning
3. GIS processing
4. Data merge
5. Feature engineering
6. Model training
7. Evaluation
8. Zone clustering
9. Explainability
10. MVDB comparison / validation

## Batch Inference

To run inference on an input file:

```bash
make inference INPUT=data/sample_inference_input.csv OUTPUT=data/processed/inference_predictions.csv
```

Optional summary output:

```bash
make inference INPUT=data/sample_inference_input.csv OUTPUT=data/processed/inference_predictions.csv SUMMARY_OUTPUT=reports/inference_summary.json
```

## Logs

Useful log commands:

```bash
make logs
make tail-log
make tail-backend-console
make tail-frontend-log
```

Log locations:
- `logs/backend/valuation_poc.log`
- `logs/backend/api-console.log`
- `logs/frontend/vite-dev.log`

## Beginner Setup Checklist

Use this checklist if you want the shortest path to a working local setup:

1. Install Conda and Node.js.
2. Clone the repo.
3. Run `conda env create -f environment.yml`.
4. Run `conda activate valuation-poc`.
5. Run `cd frontend && npm install && cd ..`.
6. Copy all three env example files.
7. Put your raw data files inside `data/`.
8. If you only want to run the app, start with `make api` and `make frontend`.
9. Only run `make phase1` to `make phase10` if you want to rebuild the ML/GIS pipeline.
10. Open `http://127.0.0.1:5173`.

## Common Problems

### Do I need to run all phases after cloning?

No. Only users who want to regenerate the pipeline from raw data need to run all phases.

If you only want to run the app or review the system, start the backend and frontend first. Run the phases only if required artifacts are missing.

### `make` does not work on Windows

Use WSL Ubuntu and run the repo from there. The scripts are Bash-based.

### Frontend cannot reach backend

Check:
- backend is running on `127.0.0.1:8000`
- `frontend/.env` contains `VITE_API_BASE_URL=http://127.0.0.1:8000`
- no other process is using port `8000`

### Data files are not found

Check:
- files exist inside `data/`
- filenames match the values in `.env` and `backend/.env`
- shapefile sidecar files such as `.dbf` and `.shx` are present with the `.shp`

### GIS dependencies fail to install

Use the Conda setup from `environment.yml`. It is the safest option for `geopandas`, `fiona`, `pyproj`, and `shapely`.

## Notes

- The project follows an **ML/GIS-first** workflow.
- Raw data, logs, and local env files are intentionally kept out of git.
- Shared artifacts are stored at repo root so backend and frontend can use the same outputs during the PoC stage.
- If trained artifacts are not present, app-only users may still need a developer to generate them first.

## Next Files To Read

After this README, the best files to open are:
- `AGENTS.md`
- `use_case_1_property_valuation_implementation_plan.md`
- `backend/README.md`
- `frontend/README.md`
