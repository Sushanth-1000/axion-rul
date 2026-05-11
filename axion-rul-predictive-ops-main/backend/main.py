from __future__ import annotations

from datetime import datetime, timezone
from math import sin
from random import Random
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import joblib
import pandas as pd
import os

model_path = os.path.join(os.path.dirname(__file__), "rul_model.joblib")
try:
    ml_model = joblib.load(model_path)
    print("Successfully loaded ML model for predictions.")
except Exception as e:
    print(f"Warning: Could not load ML model: {e}")
    ml_model = None


app = FastAPI(title="AXION/RUL API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


MODELS = ["Trent XWB-97", "Trent 1000", "Trent 7000", "Pearl 700", "UltraFan-Demo"]
FLEETS = ["Atlantic", "Pacific", "Indian", "Polar"]
LOCATIONS = ["LHR", "DXB", "SIN", "JFK", "FRA", "HND", "SYD", "GRU", "DOH", "AMS"]
ROOT_CAUSES = [
    "HPT blade creep accumulation",
    "Bearing micro-pitting (No. 4)",
    "Combustor liner thermal stress",
    "Fan blade FOD signature",
    "LPC compressor fouling",
    "Oil filter ΔP rising",
    "Vibration mode 2N drift",
]
RECOMMENDATIONS = [
    "Schedule borescope inspection within 80 cycles",
    "Reduce derated thrust 4% pending review",
    "Plan HPT module swap at next A-check",
    "Engine wash recommended within 14 days",
    "Continue monitoring; no action",
    "Replace No. 4 bearing at next opportunity",
]
MODEL_METRICS = [
    {"name": "XGBoost Regressor", "rmse": 14.2, "mae": 10.1, "r2": 0.913, "latencyMs": 18, "status": "production"},
    {"name": "LightGBM Survival", "rmse": 15.7, "mae": 11.4, "r2": 0.892, "latencyMs": 22, "status": "shadow"},
    {"name": "LSTM Sequence", "rmse": 12.9, "mae": 9.6, "r2": 0.928, "latencyMs": 64, "status": "candidate"},
    {"name": "Transformer-T", "rmse": 12.1, "mae": 9.0, "r2": 0.937, "latencyMs": 88, "status": "candidate"},
    {"name": "Random Forest", "rmse": 17.4, "mae": 12.8, "r2": 0.861, "latencyMs": 11, "status": "baseline"},
]
FEATURE_IMPORTANCE = [
    {"feature": "EGT margin trend", "value": 0.241, "direction": "negative"},
    {"feature": "Vibration RMS (2N)", "value": 0.198, "direction": "negative"},
    {"feature": "Oil ΔP rate", "value": 0.142, "direction": "negative"},
    {"feature": "Fuel flow drift", "value": 0.118, "direction": "negative"},
    {"feature": "Cycles since OH", "value": 0.094, "direction": "negative"},
    {"feature": "T2 inlet temp", "value": 0.071, "direction": "neutral"},
    {"feature": "N1 spool stability", "value": 0.058, "direction": "positive"},
    {"feature": "Bleed pressure", "value": 0.041, "direction": "neutral"},
    {"feature": "Ambient humidity", "value": 0.022, "direction": "neutral"},
    {"feature": "Thrust derate %", "value": 0.015, "direction": "positive"},
]
SENSORS = ["EGT", "Vib", "Oil", "Fuel", "N1", "T2"]


def risk_for(rul: int) -> str:
    if rul > 180:
        return "healthy"
    if rul > 100:
        return "watch"
    if rul > 40:
        return "warning"
    return "critical"


def generate_fleet(count: int = 28, seed: int = 42) -> list[dict[str, Any]]:
    rand = Random(seed)
    assets: list[dict[str, Any]] = []
    for i in range(count):
        cycles = rand.randint(50, 299)
        base_life = 320 + rand.randint(0, 119)
        rul = max(8, base_life - cycles + int((rand.random() - 0.5) * 60))
        health = max(12, min(99, int((rul / base_life) * 100 + (rand.random() - 0.5) * 8)))
        failure_prob = max(0.01, min(0.97, 1 - rul / 250 + (rand.random() - 0.5) * 0.1))
        model = MODELS[i % len(MODELS)]
        assets.append(
            {
                "id": f"ENG-{1000 + i}",
                "serial": f"RR-{model.split()[0].upper()}-{(i * 137 + 4021) % 9999}",
                "model": model,
                "fleet": FLEETS[i % len(FLEETS)],
                "location": LOCATIONS[rand.randint(0, len(LOCATIONS) - 1)],
                "cycles": cycles,
                "rul": rul,
                "health": health,
                "risk": risk_for(rul),
                "failureProb": round(failure_prob, 3),
                "lastService": f"{rand.randint(0, 89)}d ago",
                "thrust": round(92 + rand.random() * 7, 2),
                "egt": round(720 + rand.random() * 80 + (1 - rul / 300) * 60, 1),
                "vibration": round(0.8 + rand.random() * 1.2 + (1 - rul / 300) * 0.6, 3),
                "oilPressure": round(58 + rand.random() * 6, 1),
                "fuelFlow": round(9200 + rand.random() * 600, 0),
                "rootCause": ROOT_CAUSES[rand.randint(0, len(ROOT_CAUSES) - 1)],
                "recommendation": RECOMMENDATIONS[rand.randint(0, len(RECOMMENDATIONS) - 1)],
            }
        )
    return sorted(assets, key=lambda item: item["rul"])


def generate_sensor_history(asset: dict[str, Any], points: int = 120) -> list[dict[str, Any]]:
    rand = Random(asset["cycles"] + asset["rul"])
    series: list[dict[str, Any]] = []
    start_cycle = max(0, asset["cycles"] - points)
    for i in range(points):
        cycle = start_cycle + i
        t = i / points
        degrade = t ** 1.4
        noise = lambda scale=1.0: (rand.random() - 0.5) * scale
        egt = 720 + degrade * 90 + sin(i * 0.18) * 6 + noise(5)
        vibration = 0.9 + degrade * 1.4 + sin(i * 0.3) * 0.15 + noise(0.12)
        oil_pressure = 62 - degrade * 4 + noise(0.8)
        fuel_flow = 9300 + sin(i * 0.12) * 80 + degrade * 120 + noise(30)
        thrust = 96 - degrade * 3 + noise(0.4)
        projected_rul = max(0, asset["rul"] + (points - i) * 0.7)
        ci = 6 + degrade * 18
        anomaly = vibration if vibration > 1.9 + rand.random() * 0.2 and rand.random() > 0.78 else None
        series.append(
            {
                "cycle": cycle,
                "egt": round(egt, 1),
                "vibration": round(vibration, 3),
                "oilPressure": round(oil_pressure, 1),
                "fuelFlow": round(fuel_flow, 0),
                "thrust": round(thrust, 2),
                "rul": round(projected_rul, 0),
                "rulLow": round(max(0, projected_rul - ci), 0),
                "rulHigh": round(projected_rul + ci, 0),
                "failureProb": round(min(0.99, 0.05 + degrade * 0.85 + noise(0.02)), 3),
                "anomaly": anomaly,
            }
        )
    return series


def get_asset(asset_id: str) -> dict[str, Any]:
    fleet = generate_fleet()
    for asset in fleet:
        if asset["id"] == asset_id:
            return asset
    raise HTTPException(status_code=404, detail="Asset not found")


class SimulationRequest(BaseModel):
    thrust: int = Field(95, ge=80, le=100)
    ambient: int = Field(20, ge=-10, le=45)
    washInterval: int = Field(120, ge=30, le=200)
    maintenance: int = Field(60, ge=0, le=100)
    assetId: str = Field("ENG-1001")


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "timestamp": datetime.now(timezone.utc).isoformat()}


@app.get("/api/fleet")
def fleet() -> dict[str, Any]:
    return {"assets": generate_fleet()}


@app.get("/api/assets/{asset_id}")
def asset_detail(asset_id: str) -> dict[str, Any]:
    asset = get_asset(asset_id)
    return {"asset": asset, "series": generate_sensor_history(asset, 140)}


@app.get("/api/models")
def models() -> dict[str, Any]:
    return {"models": MODEL_METRICS, "featureImportance": FEATURE_IMPORTANCE}


@app.get("/api/drift")
def drift() -> dict[str, Any]:
    rand = Random(7)
    series = [
        {
            "day": i + 1,
            "psi": round(0.05 + (i / 30) * 0.18 + (rand.random() - 0.5) * 0.04, 3),
            "accuracy": round(0.94 - (i / 30) * 0.06 + (rand.random() - 0.5) * 0.01, 3),
            "threshold": 0.2,
        }
        for i in range(30)
    ]
    return {"series": series}


@app.post("/api/simulate")
def simulate(request: SimulationRequest) -> dict[str, Any]:
    asset = get_asset(request.assetId)
    base_series = generate_sensor_history(asset, 100)
    factor = 1 + (request.thrust - 90) * 0.012 + (request.ambient - 15) * 0.006 - (200 - request.washInterval) * 0.0008 - (request.maintenance / 200)

    projected = []
    
    # Prepare data for ML inference
    if ml_model is not None:
        data = []
        for point in base_series:
            data.append({
                'cycles': point['cycle'],
                'thrust': request.thrust,
                'ambient': request.ambient,
                'washInterval': request.washInterval,
                'maintenance': request.maintenance,
                'egt': point['egt'],
                'vibration': point['vibration'],
                'oilPressure': point['oilPressure'],
                'fuelFlow': point['fuelFlow']
            })
        df = pd.DataFrame(data)
        scenario_ruls = ml_model.predict(df)
    else:
        scenario_ruls = None

    for index, point in enumerate(base_series):
        baseline = point["rul"]
        if scenario_ruls is not None:
            scenario = max(0, round(scenario_ruls[index]))
        else:
            scenario = max(0, round(point["rul"] * (1 / max(0.55, factor)) - index * (factor - 1) * 0.6))
            
        aggressive = max(0, round(point["rul"] * 0.65 - index * 0.4))
        projected.append({"cycle": point["cycle"], "baseline": baseline, "scenario": scenario, "aggressive": aggressive})

    final_rul = projected[-1]
    return {
        "factor": round(factor, 3),
        "final": final_rul,
        "projected": projected,
    }
