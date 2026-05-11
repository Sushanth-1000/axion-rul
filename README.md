# AXION/RUL: Predictive Maintenance for Turbine Fleets

AXION/RUL is an end-to-end industrial AI platform engineered for aerospace and energy operators. It bridges the gap between raw sensor telemetry and explainable, actionable maintenance decisions by predicting the Remaining Useful Life (RUL) of turbofan engines.

## 🚀 Problem Statement
Unplanned downtime in aerospace and energy sectors costs millions of dollars and disrupts critical operations. Traditional maintenance schedules (run-to-failure or fixed-interval) are either too risky or too conservative. Operators need a data-driven way to monitor real-time engine health, predict exactly when an asset will fail, and understand *why* the model made that prediction.

## 💡 The Solution
AXION/RUL solves this by providing a comprehensive machine learning pipeline integrated into a real-time monitoring dashboard. 
- **Predictive ML:** Uses Random Forest regression (trained on the NASA C-MAPSS dataset) to forecast RUL.
- **Real-Time Monitoring:** Simulates live telemetry ingestion (EGT, Vibration, Oil Pressure, Fuel Flow).
- **Explainability (XAI):** Highlights top contributing signals and root causes when anomalies are detected, ensuring engineers trust the AI's recommendations.

---

## 🛠️ Tech Stack

### Data Engineering & ML Pipeline
- **Apache Spark (PySpark):** Used for heavy-duty data preprocessing, feature engineering (PCA, smoothing, normalization), and initial model experimentation.
- **Scikit-Learn & Pandas:** Used for training the lightweight production Random Forest model for sub-millisecond inference.
- **Joblib:** Model serialization.

### Backend (API & Inference)
- **FastAPI:** High-performance RESTful API serving the ML model.
- **Uvicorn:** ASGI web server.
- **Python 3.10+**

### Frontend (User Interface)
- **React 19 & Vite:** Blazing fast modern frontend framework.
- **Tailwind CSS:** For sleek, utility-first styling.
- **Recharts:** For rendering complex, interactive telemetry graphs and RUL survival curves.
- **TanStack Router:** Type-safe routing.
- **Framer Motion:** Smooth micro-animations.

---

## 🏗️ High-Level Architecture & Data Flow

1. **Telemetry Ingestion:** Sensor data (simulated for the demo) is generated, representing Exhaust Gas Temperature, Vibration, Oil Pressure, and Fuel Flow.
2. **Inference Request:** The frontend requests a simulation or asset update via REST API (`/api/simulate`).
3. **Model Prediction:** The FastAPI backend loads the pre-trained `rul_model.joblib`. It constructs a feature vector from the telemetry and environmental parameters (Thrust, Ambient Temp, Wash Interval) and runs a batch prediction.
4. **Data Visualization:** The backend returns the baseline vs. scenario RUL projections to the React frontend.
5. **Explainability Layer:** The frontend dynamically shifts feature importance bars based on which sensors are crossing anomaly thresholds (e.g., Vibration spiking).

---

## 📊 Dashboards & Features

- **Home / Landing:** Overview of the platform's capabilities with a 15-second rapid failure Demo Simulation.
- **Fleet View (`/fleet`):** A high-level table and grid view of all connected assets, sortable by risk level and health score.
- **Asset Detail (`/asset/$assetId`):** Deep dive into a single engine. Displays the RUL forecast with 95% confidence intervals, survival curves (failure probability), and live anomaly scatter plots.
- **Scenario Simulation (`/simulate`):** A "What-If" sandbox. Engineers can drag sliders to adjust Thrust Derate, Ambient Temp, and Maintenance Budgets to see how those operational changes extend or shorten the RUL in real-time.

---

## 💻 How to Run Locally

### 1. Start the Backend (FastAPI)
```bash
cd axion-rul-predictive-ops-main/backend
# Create a virtual environment (optional but recommended)
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn main:app --reload
```
*The backend will be available at `http://localhost:8000`*

### 2. Start the Frontend (Vite)
```bash
cd axion-rul-predictive-ops-main
# Install Node dependencies
npm install

# Start the development server
npm run dev
```
*The frontend will be available at `http://localhost:5173`*

---

## 🌐 Deployment

The frontend is configured to be easily deployed on **Vercel** (Free Tier).
1. Install the Vercel CLI: `npm i -g vercel`
2. Run `vercel login` and authenticate.
3. From the `axion-rul-predictive-ops-main` directory, run `vercel` and follow the prompts.

*Note: For a fully functional production deployment, the FastAPI backend must also be hosted on a service like Render or Railway, and the Vercel frontend must be configured to point to the live backend URL.*
