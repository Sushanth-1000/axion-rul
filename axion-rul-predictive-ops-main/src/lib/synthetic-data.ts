// Deterministic synthetic CMAPSS-style turbofan telemetry generator.
// Mulberry32 PRNG for reproducibility.
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type RiskLevel = "healthy" | "watch" | "warning" | "critical";

export interface Asset {
  id: string;
  serial: string;
  model: string;
  fleet: string;
  location: string;
  cycles: number;
  rul: number; // remaining useful life (cycles)
  health: number; // 0-100
  risk: RiskLevel;
  failureProb: number; // next 50 cycles
  lastService: string;
  thrust: number; // %
  egt: number; // exhaust gas temp °C
  vibration: number; // mm/s
  oilPressure: number; // psi
  fuelFlow: number; // pph
  rootCause: string;
  recommendation: string;
}

const MODELS = ["Trent XWB-97", "Trent 1000", "Trent 7000", "Pearl 700", "UltraFan-Demo"];
const FLEETS = ["Atlantic", "Pacific", "Indian", "Polar"];
const LOCATIONS = ["LHR", "DXB", "SIN", "JFK", "FRA", "HND", "SYD", "GRU", "DOH", "AMS"];
const ROOT_CAUSES = [
  "HPT blade creep accumulation",
  "Bearing micro-pitting (No. 4)",
  "Combustor liner thermal stress",
  "Fan blade FOD signature",
  "LPC compressor fouling",
  "Oil filter ΔP rising",
  "Vibration mode 2N drift",
];
const RECOMMENDATIONS = [
  "Schedule borescope inspection within 80 cycles",
  "Reduce derated thrust 4% pending review",
  "Plan HPT module swap at next A-check",
  "Engine wash recommended within 14 days",
  "Continue monitoring; no action",
  "Replace No. 4 bearing at next opportunity",
];

function riskFor(rul: number): RiskLevel {
  if (rul > 180) return "healthy";
  if (rul > 100) return "watch";
  if (rul > 40) return "warning";
  return "critical";
}

export function generateFleet(count = 24, seed = 42): Asset[] {
  const rand = mulberry32(seed);
  const assets: Asset[] = [];
  for (let i = 0; i < count; i++) {
    const cycles = Math.floor(rand() * 250) + 50;
    const baseLife = 320 + Math.floor(rand() * 120);
    const rul = Math.max(8, baseLife - cycles + Math.floor((rand() - 0.5) * 60));
    const health = Math.max(12, Math.min(99, Math.floor((rul / baseLife) * 100 + (rand() - 0.5) * 8)));
    const failureProb = Math.max(0.01, Math.min(0.97, 1 - rul / 250 + (rand() - 0.5) * 0.1));
    assets.push({
      id: `ENG-${(1000 + i).toString()}`,
      serial: `RR-${MODELS[i % MODELS.length].split(" ")[0].toUpperCase()}-${(i * 137 + 4021) % 9999}`,
      model: MODELS[i % MODELS.length],
      fleet: FLEETS[i % FLEETS.length],
      location: LOCATIONS[Math.floor(rand() * LOCATIONS.length)],
      cycles,
      rul,
      health,
      risk: riskFor(rul),
      failureProb,
      lastService: `${Math.floor(rand() * 90)}d ago`,
      thrust: 92 + rand() * 7,
      egt: 720 + rand() * 80 + (1 - rul / 300) * 60,
      vibration: 0.8 + rand() * 1.2 + (1 - rul / 300) * 0.6,
      oilPressure: 58 + rand() * 6,
      fuelFlow: 9200 + rand() * 600,
      rootCause: ROOT_CAUSES[Math.floor(rand() * ROOT_CAUSES.length)],
      recommendation: RECOMMENDATIONS[Math.floor(rand() * RECOMMENDATIONS.length)],
    });
  }
  return assets.sort((a, b) => a.rul - b.rul);
}

export interface SensorPoint {
  cycle: number;
  egt: number;
  vibration: number;
  oilPressure: number;
  fuelFlow: number;
  thrust: number;
  rul: number;
  rulLow: number;
  rulHigh: number;
  failureProb: number;
  anomaly: number | null;
}

export function generateSensorHistory(asset: Asset, points = 120): SensorPoint[] {
  const rand = mulberry32(asset.cycles + asset.rul);
  const series: SensorPoint[] = [];
  const startCycle = Math.max(0, asset.cycles - points);
  for (let i = 0; i < points; i++) {
    const cycle = startCycle + i;
    const t = i / points;
    const degrade = Math.pow(t, 1.4);
    const noise = () => (rand() - 0.5) * 1.0;
    const egt = 720 + degrade * 90 + Math.sin(i * 0.18) * 6 + noise() * 5;
    const vibration = 0.9 + degrade * 1.4 + Math.sin(i * 0.3) * 0.15 + noise() * 0.12;
    const oilPressure = 62 - degrade * 4 + noise() * 0.8;
    const fuelFlow = 9300 + Math.sin(i * 0.12) * 80 + degrade * 120 + noise() * 30;
    const thrust = 96 - degrade * 3 + noise() * 0.4;
    const projectedRul = Math.max(0, asset.rul + (points - i) * 0.7);
    const ci = 6 + degrade * 18;
    const anomaly = vibration > 1.9 + rand() * 0.2 && rand() > 0.78 ? vibration : null;
    series.push({
      cycle,
      egt: +egt.toFixed(1),
      vibration: +vibration.toFixed(3),
      oilPressure: +oilPressure.toFixed(1),
      fuelFlow: +fuelFlow.toFixed(0),
      thrust: +thrust.toFixed(2),
      rul: +projectedRul.toFixed(0),
      rulLow: +Math.max(0, projectedRul - ci).toFixed(0),
      rulHigh: +(projectedRul + ci).toFixed(0),
      failureProb: +Math.min(0.99, 0.05 + degrade * 0.85 + noise() * 0.02).toFixed(3),
      anomaly,
    });
  }
  return series;
}

export function generateDemoSensorHistory(asset: Asset, points = 100): SensorPoint[] {
  const rand = mulberry32(asset.cycles);
  const series: SensorPoint[] = [];
  const startCycle = asset.cycles;
  for (let i = 0; i < points; i++) {
    const cycle = startCycle + i;
    // t goes from 0 to 1 over the duration of the demo
    const t = i / (points - 1);
    
    // Non-linear severe degradation curve (health crashes at the end)
    const degrade = Math.pow(t, 2.5);
    const noise = () => (rand() - 0.5) * 1.5;
    
    // EGT drifts up, then spikes
    const egt = 720 + degrade * 120 + Math.sin(i * 0.18) * 6 + noise() * 6;
    
    // Vibration is stable, then suddenly goes non-linear (anomalies)
    const vibration = 0.9 + Math.pow(degrade, 1.5) * 2.5 + Math.sin(i * 0.3) * 0.15 + noise() * 0.15;
    
    const oilPressure = 62 - degrade * 8 + noise() * 1.0;
    const fuelFlow = 9300 + Math.sin(i * 0.12) * 80 + degrade * 200 + noise() * 40;
    const thrust = 96 - degrade * 5 + noise() * 0.5;
    
    // RUL goes from e.g., 60 straight down to 0
    const projectedRul = Math.max(0, 60 * (1 - t));
    const ci = 6 + degrade * 20;
    
    // Anomaly logic: When vibration crosses 1.8, or randomly if very degraded
    const anomaly = vibration > 1.8 ? vibration : null;
    
    // Failure probability surges at the end
    const failureProb = Math.min(0.99, Math.pow(t, 3) + noise() * 0.05);
    
    series.push({
      cycle,
      egt: +egt.toFixed(1),
      vibration: +vibration.toFixed(3),
      oilPressure: +oilPressure.toFixed(1),
      fuelFlow: +fuelFlow.toFixed(0),
      thrust: +thrust.toFixed(2),
      rul: +projectedRul.toFixed(0),
      rulLow: +Math.max(0, projectedRul - ci).toFixed(0),
      rulHigh: +(projectedRul + ci).toFixed(0),
      failureProb: +Math.max(0.01, failureProb).toFixed(3),
      anomaly,
    });
  }
  return series;
}


export const FEATURE_IMPORTANCE = [
  { feature: "EGT margin trend", value: 0.241, direction: "negative" as const },
  { feature: "Vibration RMS (2N)", value: 0.198, direction: "negative" as const },
  { feature: "Oil ΔP rate", value: 0.142, direction: "negative" as const },
  { feature: "Fuel flow drift", value: 0.118, direction: "negative" as const },
  { feature: "Cycles since OH", value: 0.094, direction: "negative" as const },
  { feature: "T2 inlet temp", value: 0.071, direction: "neutral" as const },
  { feature: "N1 spool stability", value: 0.058, direction: "positive" as const },
  { feature: "Bleed pressure", value: 0.041, direction: "neutral" as const },
  { feature: "Ambient humidity", value: 0.022, direction: "neutral" as const },
  { feature: "Thrust derate %", value: 0.015, direction: "positive" as const },
];

export const SENSOR_CORRELATIONS = [
  { x: "EGT", y: "EGT", v: 1.0 }, { x: "EGT", y: "Vib", v: 0.72 }, { x: "EGT", y: "Oil", v: -0.61 }, { x: "EGT", y: "Fuel", v: 0.58 }, { x: "EGT", y: "N1", v: 0.34 }, { x: "EGT", y: "T2", v: 0.41 },
  { x: "Vib", y: "EGT", v: 0.72 }, { x: "Vib", y: "Vib", v: 1.0 }, { x: "Vib", y: "Oil", v: -0.45 }, { x: "Vib", y: "Fuel", v: 0.39 }, { x: "Vib", y: "N1", v: 0.51 }, { x: "Vib", y: "T2", v: 0.18 },
  { x: "Oil", y: "EGT", v: -0.61 }, { x: "Oil", y: "Vib", v: -0.45 }, { x: "Oil", y: "Oil", v: 1.0 }, { x: "Oil", y: "Fuel", v: -0.32 }, { x: "Oil", y: "N1", v: -0.21 }, { x: "Oil", y: "T2", v: -0.14 },
  { x: "Fuel", y: "EGT", v: 0.58 }, { x: "Fuel", y: "Vib", v: 0.39 }, { x: "Fuel", y: "Oil", v: -0.32 }, { x: "Fuel", y: "Fuel", v: 1.0 }, { x: "Fuel", y: "N1", v: 0.66 }, { x: "Fuel", y: "T2", v: 0.27 },
  { x: "N1", y: "EGT", v: 0.34 }, { x: "N1", y: "Vib", v: 0.51 }, { x: "N1", y: "Oil", v: -0.21 }, { x: "N1", y: "Fuel", v: 0.66 }, { x: "N1", y: "N1", v: 1.0 }, { x: "N1", y: "T2", v: 0.22 },
  { x: "T2", y: "EGT", v: 0.41 }, { x: "T2", y: "Vib", v: 0.18 }, { x: "T2", y: "Oil", v: -0.14 }, { x: "T2", y: "Fuel", v: 0.27 }, { x: "T2", y: "N1", v: 0.22 }, { x: "T2", y: "T2", v: 1.0 },
];

export const MODEL_METRICS = [
  { name: "XGBoost Regressor", rmse: 14.2, mae: 10.1, r2: 0.913, latencyMs: 18, status: "production" },
  { name: "LightGBM Survival", rmse: 15.7, mae: 11.4, r2: 0.892, latencyMs: 22, status: "shadow" },
  { name: "LSTM Sequence", rmse: 12.9, mae: 9.6, r2: 0.928, latencyMs: 64, status: "candidate" },
  { name: "Transformer-T", rmse: 12.1, mae: 9.0, r2: 0.937, latencyMs: 88, status: "candidate" },
  { name: "Random Forest", rmse: 17.4, mae: 12.8, r2: 0.861, latencyMs: 11, status: "baseline" },
];

export function getDriftSeries(seed = 7) {
  const rand = mulberry32(seed);
  return Array.from({ length: 30 }, (_, i) => ({
    day: i + 1,
    psi: +(0.05 + (i / 30) * 0.18 + (rand() - 0.5) * 0.04).toFixed(3),
    accuracy: +(0.94 - (i / 30) * 0.06 + (rand() - 0.5) * 0.01).toFixed(3),
    threshold: 0.2,
  }));
}
