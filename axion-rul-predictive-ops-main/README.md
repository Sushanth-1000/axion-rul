# AXION/RUL Predictive Ops

AXION/RUL Predictive Ops is an industrial predictive maintenance dashboard for turbine fleets. It focuses on remaining useful life (RUL) forecasting, anomaly detection, explainable model outputs, alert routing, and maintenance decision support. The live demo is available at [https://axion-rul-predictive-ops.lovable.app](https://axion-rul-predictive-ops.lovable.app).

## Problem Statement

Operators of aerospace and energy turbine fleets need to detect degradation before failure, but the raw telemetry is noisy, high-volume, and difficult to interpret. Traditional maintenance workflows often react too late, which increases unplanned downtime, cost, and operational risk.

This project addresses that problem by turning raw sensor streams into actionable maintenance guidance. The platform is designed to help engineers answer three questions quickly:

1. Which assets are at highest risk?
2. Why is the model flagging this asset?
3. What maintenance action should happen next?

## Project Scope

This repository is now structured as a full-stack industrial AI application.

- The React and TanStack Start frontend presents the operational dashboard.
- The Python FastAPI backend serves fleet, asset, drift, model, and simulation data.
- The two PySpark notebooks define the preprocessing and predictive analytics workflow for the CMAPSS turbofan dataset.

The frontend consumes API data when the backend is available and falls back to deterministic synthetic telemetry when it is not, so the app remains usable in development while still reflecting a real service architecture.

## High-Level Design

The system is organized into three layers:

- Presentation layer: TanStack Start, React, Vite, and the dashboard shell
- Service layer: FastAPI endpoints for telemetry, model metadata, drift, and simulation
- ML layer: the notebooks that preprocess CMAPSS telemetry and compare Spark ML models

The UI is organized around a shared shell and a set of route-level views:

- Home and positioning page
- Fleet health overview
- Individual asset detail view
- Telemetry ingestion workflow
- Explainability and model insights
- Alerts and maintenance queue
- Scenario simulation
- Model monitoring and drift tracking

The design language is intentionally industrial: a dark gunmetal palette, cyan and amber signal colors, monospaced operational labels, and chart-driven panels that resemble an engineering control room rather than a generic SaaS dashboard.

## Data Used For Training And Simulation

The notebooks use the NASA C-MAPSS turbofan engine degradation simulation dataset. That dataset is the training foundation for the preprocessing and predictive analytics workflow, and the backend mirrors the same asset and telemetry shape for the live application.

### Asset And Fleet Data

- Fleet identifiers, engine serial numbers, and model families
- Operating location and fleet grouping
- Cycles accumulated over time
- Remaining useful life measured in cycles
- Health score, risk level, and failure probability

### Sensor And Feature Data

- Exhaust gas temperature (EGT)
- Vibration intensity
- Trend-based degradation signals derived from cycle accumulation
- Confidence intervals around forecasted RUL
- Highlighted anomaly points for abnormal sensor behavior

### Synthetic Dataset Characteristics

- Deterministic generation so the same assets and trajectories are reproducible across refreshes
- Multi-model fleet coverage across several turbine families
- Strong coupling between increasing cycles, declining RUL, rising failure probability, and worsening sensor trends
- Built-in outliers and anomaly markers to support alerting and explainability views

### Training Data Framing

For the purpose of this project, the training data is best understood as a supervised tabular time-series dataset:

- Inputs: cycle count, sensor readings, fleet/model metadata, and derived health features
- Target: remaining useful life in cycles
- Secondary signals: failure probability, risk tier, and anomaly labels

The notebooks remain the source of truth for preprocessing and model experimentation. The FastAPI backend then exposes the operational data shape to the frontend so the dashboard behaves like a real full-stack product.

## Architecture Diagram

```mermaid
flowchart LR
  U[Engineer / Operator] --> B[React Frontend]
  B --> S[App Shell]
  S --> R1[Route Pages]
  R1 --> F[Fleet Dashboard]
  R1 --> A[Asset Detail]
  R1 --> I[Ingest Workflow]
  R1 --> X[Insights]
  R1 --> L[Alerts]
  R1 --> M[Monitoring]
  R1 --> Q[Scenario Simulation]

  B --> API[FastAPI Backend]
  API --> D[Synthetic or notebook-derived telemetry]
  API --> M1[Model registry + drift]
  API --> S1[Simulation endpoint]

  D --> C[Charts, KPIs, Tables]
  M1 --> C
  S1 --> C
  C --> V[Maintenance Decisions]
```

## ML Workflow Diagram

```mermaid
flowchart LR
  A[CMAPSS telemetry / synthetic fleet data] --> B[Notebook I preprocessing]
  B --> C[Parquet / feature tables]
  C --> D[Notebook II predictive analytics]
  D --> E[Regression models]
  D --> F[Classification models]
  E --> G[RUL forecast + confidence band]
  F --> H[Failure zone / risk class]
  G --> I[Explainability + decision support]
  H --> I
  I --> J[Monitoring and retraining hooks]
```

## Data Flow Diagram

```mermaid
flowchart TD
  T[Sensor and fleet telemetry] --> P[Notebook I cleaning and feature engineering]
  P --> R[Notebook II training and evaluation]
  R --> E[Explainability and attribution]
  R --> N[Anomaly detection and risk class]
  E --> O[Backend API + frontend decisions]
  N --> O
  O --> A[Maintenance actions]
  R --> D[Monitoring and drift checks]
  D --> U[Retraining hooks]
```

## Use Case Scenario

1. A maintenance engineer opens the Fleet dashboard and sees several engines sorted by RUL and risk.
2. One engine is marked critical, so the engineer clicks through to the Asset Detail page.
3. The asset view shows the forecast curve, confidence bands, failure probability, sensor trends, and likely root cause.
4. The engineer reviews the recommendation, exports a report, and schedules maintenance.
5. If the issue affects the broader fleet, the engineer checks Alerts for the prioritized queue and confirms routing to Slack, PagerDuty, or a work-order system.
6. If operating conditions are changing, the engineer uses Scenario Simulation to test how thrust derate, ambient temperature, wash cadence, or maintenance budget affect future RUL.

## Machine Learning Models Used

The notebooks and full-stack app present the following model families and methods:

### RUL Forecasting Models

- LinearRegression
- GeneralizedLinearRegression
- DecisionTreeRegressor
- RandomForest as a baseline comparator in the dashboard narrative

### Classification Models

- LogisticRegression
- DecisionTreeClassifier
- RandomForestClassifier
- MultilayerPerceptronClassifier

### Explainability And Evaluation Methods

- CrossValidator and ParamGridBuilder for model selection
- RegressionEvaluator for regression performance
- BinaryClassificationEvaluator for binary failure prediction
- MulticlassClassificationEvaluator for failure-zone classification
- Feature importance and attribution panels in the frontend

### Methods Used To Produce The Demo Behavior

- Spark session setup and RDD/DataFrame ingestion in Notebook I
- Missing-value cleanup, filtering, smoothing, normalization, standardization, and PCA in Notebook I
- RUL labeling and sliding-window feature engineering in Notebook I
- Model comparison across regression and classification tasks in Notebook II
- Deterministic backend telemetry generation for local development and demo fallback
- Scenario-based forward simulation for what-if analysis
- Risk bucketing logic that maps RUL ranges to healthy, watch, warning, and critical states

## Core Components

### Shared Shell

- Persistent header and footer across the app
- Fleet navigation for the main operational areas
- Live-status treatment and branded identity for AXION/RUL

### Fleet Operations

- Fleet summary metrics
- Risk distribution charts
- RUL-by-model analytics
- Asset roster with search and risk filtering

### Asset Intelligence

- Per-engine health score and predicted RUL
- Confidence intervals around forecast curves
- Failure probability and anomaly overlays
- Recommended action and root-cause summary

### Ingestion Workflow

- Upload or stream telemetry data
- Schema validation and mapping
- Missing-value imputation and feature engineering
- Batch inference after preprocessing

### Explainability Layer

- Global feature importance
- SHAP-style attribution view
- Sensor correlation matrix
- Model performance comparison

### Alerts and Decision Support

- Auto-prioritized maintenance queue
- Failure probability and operational impact ranking
- Maintenance action catalog
- Alert routing integrations

### Monitoring and Simulation

- Inference latency tracking
- PSI drift monitoring
- Infrastructure health summary
- What-if analysis for operating conditions

## End-To-End Use Of The Models

1. Telemetry is generated or ingested for each asset.
2. Features are derived from cycles, sensor values, and fleet context.
3. The RUL model predicts remaining useful life and produces a confidence interval.
4. The anomaly layer highlights unusual sensor behavior.
5. Explainability layers identify the strongest drivers behind the forecast.
6. Monitoring tracks drift, latency, and model quality so retraining can be triggered when needed.

## Design System Notes

The UI uses a deliberately technical visual system:

- Typography: Space Grotesk for headings and JetBrains Mono for operational labels
- Color language: cyan for primary signal, amber for warning, green for success, red for danger
- Background treatment: layered grid texture and gradient panels to evoke a control-room interface
- Motion: subtle transitions and staged reveals rather than generic micro-interactions

## Technology Stack

- React 19
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS 4
- Recharts for data visualization
- Framer Motion for motion and staging
- Lucide React for icons
- React Query for data orchestration

## Implementation Notes

- The React frontend reads from the FastAPI backend when it is running and falls back to synthetic local data when it is not.
- The notebooks are the training and experimentation layer for preprocessing and predictive analytics.
- The backend exposes API endpoints for fleet, assets, drift, models, and scenario simulation so the UI behaves like a true full-stack app.

## Repository Structure

- `src/routes/` route-level pages for the dashboard experience
- `src/components/` shared shell, layout blocks, and UI primitives
- `src/lib/` synthetic telemetry, API client helpers, error handling, and utilities
- `src/styles.css` global theme tokens, gradients, and typography
- `public/notebooks/` downloadable copies of the two integrated notebooks
- `backend/` FastAPI service for fleet, asset, drift, model, and simulation endpoints

## Local Setup

### Frontend

```bash
npm install
npm run dev
```

### Backend

```bash
pip install -r backend/requirements.txt
uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

### Other Useful Commands

```bash
npm run build
npm run preview
npm run lint
```

If you want the frontend to point at a different API host, set `VITE_API_BASE_URL` before starting Vite.

## Full-Stack Integration

The React app and FastAPI backend are designed to work together as one product. The frontend handles the operational UI, while the backend provides fleet telemetry, model registry information, drift checks, and simulation outputs. The two notebooks capture the training workflow used to shape the preprocessing and predictive analytics story, and the live deployed demo remains available at [https://axion-rul-predictive-ops.lovable.app](https://axion-rul-predictive-ops.lovable.app).

## Notes

This repository now behaves as a full-stack predictive maintenance demo with a real backend boundary. The structure is suitable for swapping the synthetic fallback for trained model artifacts and a production data source later without changing the user experience.