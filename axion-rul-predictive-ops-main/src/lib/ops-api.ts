import { generateFleet, generateSensorHistory, getDriftSeries, MODEL_METRICS, FEATURE_IMPORTANCE, type Asset, type SensorPoint } from "@/lib/synthetic-data";

const DEFAULT_API_BASE_URL = "http://localhost:8000";

type FleetResponse = { assets: Asset[] };
type AssetResponse = { asset: Asset; series: SensorPoint[] };
type ModelsResponse = { models: typeof MODEL_METRICS; featureImportance: typeof FEATURE_IMPORTANCE };
type DriftResponse = { series: ReturnType<typeof getDriftSeries> };
type SimulationResponse = {
  factor: number;
  final: { cycle: number; baseline: number; scenario: number; aggressive: number };
  projected: Array<{ cycle: number; baseline: number; scenario: number; aggressive: number }>;
};

function apiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL;
}

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${apiBaseUrl()}${path}`);
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function loadFleetData(fallback: Asset[] = generateFleet(28, 42)) {
  const payload = await fetchJson<FleetResponse>("/api/fleet");
  return payload?.assets ?? fallback;
}

export async function loadAssetData(assetId: string, fallbackFleet: Asset[] = generateFleet(28, 42)) {
  const payload = await fetchJson<AssetResponse>(`/api/assets/${encodeURIComponent(assetId)}`);
  if (payload) {
    return payload;
  }
  const asset = fallbackFleet.find((entry) => entry.id === assetId) ?? fallbackFleet[0];
  return { asset, series: generateSensorHistory(asset, 140) };
}

export async function loadModelData() {
  const payload = await fetchJson<ModelsResponse>("/api/models");
  return payload ?? { models: MODEL_METRICS, featureImportance: FEATURE_IMPORTANCE };
}

export async function loadDriftData() {
  const payload = await fetchJson<DriftResponse>("/api/drift");
  return payload?.series ?? getDriftSeries();
}

export async function runSimulation(payload: {
  thrust: number;
  ambient: number;
  washInterval: number;
  maintenance: number;
  assetId: string;
}) {
  const response = await fetch(`${apiBaseUrl()}/api/simulate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as SimulationResponse;
}
