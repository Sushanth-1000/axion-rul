import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Panel, PanelHeader, Stagger } from "@/components/ui-blocks";
import { FEATURE_IMPORTANCE, SENSOR_CORRELATIONS, MODEL_METRICS, generateSensorHistory, generateFleet } from "@/lib/synthetic-data";
import { loadModelData } from "@/lib/ops-api";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line, Cell,
} from "recharts";

export const Route = createFileRoute("/insights")({
  component: Insights,
  head: () => ({ meta: [
    { title: "Model Insights · AXION/RUL" },
    { name: "description", content: "Explainability, feature importance, SHAP attribution, and model performance comparison." },
  ]}),
});

const SHAP_SAMPLE = [
  { feature: "EGT margin trend", impact: -0.34 },
  { feature: "Vibration RMS (2N)", impact: -0.28 },
  { feature: "Oil ΔP rate", impact: -0.19 },
  { feature: "Cycles since OH", impact: -0.14 },
  { feature: "Fuel flow drift", impact: -0.11 },
  { feature: "Bleed pressure", impact: 0.06 },
  { feature: "Thrust derate %", impact: 0.09 },
  { feature: "N1 spool stability", impact: 0.13 },
];

const sensors = ["EGT", "Vib", "Oil", "Fuel", "N1", "T2"];

function heatColor(v: number) {
  // diverging cyan ↔ amber/red
  if (v > 0) return `oklch(0.78 ${0.14 * v} 200 / ${0.2 + 0.8 * v})`;
  return `oklch(0.7 ${0.18 * Math.abs(v)} 25 / ${0.2 + 0.8 * Math.abs(v)})`;
}

function Insights() {
  const fleet = generateFleet(6, 19);
  const series = generateSensorHistory(fleet[0], 60);
  const [modelMetrics, setModelMetrics] = useState(MODEL_METRICS);
  const [featureImportance, setFeatureImportance] = useState(FEATURE_IMPORTANCE);

  useEffect(() => {
    let active = true;
    void loadModelData().then((payload) => {
      if (!active) return;
      setModelMetrics(payload.models);
      setFeatureImportance(payload.featureImportance);
    });
    return () => {
      active = false;
    };
  }, []);
  const radar = sensors.map((s, i) => ({
    sensor: s,
    actual: 60 + Math.sin(i) * 20 + 15,
    nominal: 70,
  }));

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] px-6 py-8">
        <Stagger>
          <div className="mb-6">
            <div className="text-[11px] uppercase tracking-[0.25em] font-mono text-primary">Explainability</div>
            <h1 className="text-3xl font-semibold tracking-tight mt-1">Model Insights</h1>
            <p className="text-sm text-muted-foreground mt-1">Feature attribution, sensor correlations, and head-to-head model performance.</p>
          </div>
        </Stagger>

        <div className="grid lg:grid-cols-3 gap-4 mb-6">
          <Stagger delay={0.05}>
            <Panel className="lg:col-span-2">
              <PanelHeader title="Global Feature Importance" subtitle="Permutation importance · production model" />
              <div className="h-80">
                <ResponsiveContainer>
                  <BarChart data={featureImportance} layout="vertical" margin={{ left: 30 }}>
                    <CartesianGrid stroke="var(--grid)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis type="category" dataKey="feature" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} stroke="var(--border)" width={140} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} cursor={{ fill: "var(--accent)" }} />
                    <Bar dataKey="value" fill="var(--primary)" radius={[0, 4, 4, 0]}>
                      {featureImportance.map((f, i) => <Cell key={i} fill={f.direction === "negative" ? "var(--warning)" : f.direction === "positive" ? "var(--success)" : "var(--primary)"} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>

          <Stagger delay={0.1}>
            <Panel>
              <PanelHeader title="Sensor Health Profile" subtitle="vs nominal envelope" />
              <div className="h-80">
                <ResponsiveContainer>
                  <RadarChart data={radar}>
                    <PolarGrid stroke="var(--grid)" />
                    <PolarAngleAxis dataKey="sensor" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
                    <PolarRadiusAxis tick={{ fill: "var(--muted-foreground)", fontSize: 9 }} stroke="var(--border)" />
                    <Radar dataKey="nominal" stroke="var(--success)" fill="var(--success)" fillOpacity={0.1} />
                    <Radar dataKey="actual" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.3} strokeWidth={2} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mb-6">
          <Stagger delay={0.15}>
            <Panel className="lg:col-span-1">
              <PanelHeader title="SHAP Attribution" subtitle="Sample · ENG-1003" />
              <div className="space-y-1.5">
                {SHAP_SAMPLE.map(s => {
                  const w = Math.abs(s.impact) * 180;
                  const neg = s.impact < 0;
                  return (
                    <div key={s.feature} className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground w-32 truncate">{s.feature}</span>
                      <div className="flex-1 flex items-center justify-center relative h-5">
                        <div className="absolute h-px w-full bg-border" />
                        <div className={`absolute h-3 rounded ${neg ? "bg-danger/70 right-1/2" : "bg-success/70 left-1/2"}`} style={{ width: w }} />
                      </div>
                      <span className={`font-mono tabular-nums w-12 text-right ${neg ? "text-danger" : "text-success"}`}>{s.impact > 0 ? "+" : ""}{s.impact.toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>
            </Panel>
          </Stagger>

          <Stagger delay={0.2}>
            <Panel className="lg:col-span-2">
              <PanelHeader title="Sensor Correlation Matrix" subtitle="Pearson · last 30d" />
              <div className="grid grid-cols-7 gap-1 text-[10px] font-mono">
                <div />
                {sensors.map(s => <div key={s} className="text-center text-muted-foreground py-1">{s}</div>)}
                {sensors.map(y => (
                  <>
                    <div key={y + "l"} className="text-muted-foreground py-2">{y}</div>
                    {sensors.map(x => {
                      const cell = SENSOR_CORRELATIONS.find(c => c.x === x && c.y === y);
                      const v = cell?.v ?? 0;
                      return (
                        <div key={x + y} className="aspect-square rounded grid place-items-center font-mono tabular-nums" style={{ background: heatColor(v), color: Math.abs(v) > 0.5 ? "var(--background)" : "var(--foreground)" }}>
                          {v.toFixed(2)}
                        </div>
                      );
                    })}
                  </>
                ))}
              </div>
            </Panel>
          </Stagger>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <Stagger delay={0.25}>
            <Panel>
              <PanelHeader title="Model Performance Comparison" subtitle="Cross-validated on 5 folds" />
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">
                    <tr><th className="text-left py-2">Model</th><th className="text-right">RMSE</th><th className="text-right">MAE</th><th className="text-right">R²</th><th className="text-right">p99 ms</th><th className="text-right">Status</th></tr>
                  </thead>
                  <tbody>
                    {modelMetrics.map(m => (
                      <tr key={m.name} className="border-t border-border">
                        <td className="py-2.5 text-xs font-medium">{m.name}</td>
                        <td className="text-right font-mono tabular-nums text-xs">{m.rmse}</td>
                        <td className="text-right font-mono tabular-nums text-xs">{m.mae}</td>
                        <td className="text-right font-mono tabular-nums text-xs text-primary">{m.r2}</td>
                        <td className="text-right font-mono tabular-nums text-xs">{m.latencyMs}</td>
                        <td className="text-right">
                          <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            m.status === "production" ? "border-success/40 text-success bg-success/10"
                            : m.status === "candidate" ? "border-primary/40 text-primary bg-primary/10"
                            : m.status === "shadow" ? "border-warning/40 text-warning bg-warning/10"
                            : "border-border text-muted-foreground"
                          }`}>{m.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </Stagger>

          <Stagger delay={0.3}>
            <Panel>
              <PanelHeader title="Prediction vs Actual" subtitle="Holdout set · last 60 cycles" />
              <div className="h-72">
                <ResponsiveContainer>
                  <LineChart data={series}>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="cycle" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <Line dataKey="rul" stroke="var(--primary)" strokeWidth={2.5} dot={false} name="Predicted" />
                    <Line dataKey="rulHigh" stroke="var(--warning)" strokeWidth={1} strokeDasharray="3 3" dot={false} name="Actual" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
        </div>
      </div>
    </AppShell>
  );
}
