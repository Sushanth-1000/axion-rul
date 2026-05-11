import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Panel, PanelHeader, Stagger, Kpi } from "@/components/ui-blocks";
import { generateFleet, generateSensorHistory } from "@/lib/synthetic-data";
import { runSimulation } from "@/lib/ops-api";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";
import { FlaskConical, Play } from "lucide-react";

export const Route = createFileRoute("/simulate")({
  component: Simulate,
  head: () => ({ meta: [
    { title: "Scenario Simulation · AXION/RUL" },
    { name: "description", content: "What-if analysis: explore how operating conditions and maintenance actions reshape RUL and risk curves." },
  ]}),
});

function Simulate() {
  const fleet = useMemo(() => generateFleet(8, 99), []);
  const [thrust, setThrust] = useState(95);
  const [ambient, setAmbient] = useState(20);
  const [washInterval, setWashInterval] = useState(120);
  const [maintenance, setMaintenance] = useState(60);
  const [projected, setProjected] = useState(() => {
    const baseSeries = generateSensorHistory(fleet[1], 100);
    return baseSeries.map((p, i) => ({
      cycle: p.cycle,
      baseline: p.rul,
      scenario: Math.max(0, Math.round(p.rul * 0.85 - i * 0.2)),
      aggressive: Math.max(0, Math.round(p.rul * 0.65 - i * 0.4)),
    }));
  });

  const baseSeries = useMemo(() => generateSensorHistory(fleet[1], 100), [fleet]);

  // factor: higher thrust + higher ambient = faster degradation; wash & maintenance = slower
  const factor =
    1 +
    (thrust - 90) * 0.012 +
    (ambient - 15) * 0.006 -
    (200 - washInterval) * 0.0008 -
    (maintenance / 200);

  useEffect(() => {
    let active = true;
    void runSimulation({
      thrust,
      ambient,
      washInterval,
      maintenance,
      assetId: fleet[1].id,
    }).then((result) => {
      if (active && result) {
        setProjected(result.projected);
      }
    });
    return () => {
      active = false;
    };
  }, [thrust, ambient, washInterval, maintenance, fleet]);

  const finalRul = projected[projected.length - 1];
  const delta = finalRul.scenario - finalRul.baseline;

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] px-6 py-8">
        <Stagger>
          <div className="mb-6">
            <div className="text-[11px] uppercase tracking-[0.25em] font-mono text-primary">What-if</div>
            <h1 className="text-3xl font-semibold tracking-tight mt-1">Scenario Simulation</h1>
            <p className="text-sm text-muted-foreground mt-1">Tune operating envelope and intervention cadence to see RUL response in real time.</p>
          </div>
        </Stagger>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Stagger><Kpi label="Baseline RUL" value={finalRul.baseline} unit="cyc" /></Stagger>
          <Stagger delay={0.05}><Kpi label="Scenario RUL" value={finalRul.scenario} unit="cyc" tone="primary" /></Stagger>
          <Stagger delay={0.1}><Kpi label="Δ vs Baseline" value={`${delta > 0 ? "+" : ""}${delta}`} unit="cyc" tone={delta > 0 ? "success" : "danger"} /></Stagger>
          <Stagger delay={0.15}><Kpi label="Stress Factor" value={factor.toFixed(2)} unit="×" tone={factor > 1.05 ? "warning" : "success"} /></Stagger>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <Stagger delay={0.2}>
            <Panel>
              <PanelHeader title="Operating Envelope" subtitle="Drag to explore" />
              <div className="space-y-5">
                {[
                  { l: "Thrust derate", v: thrust, set: setThrust, min: 80, max: 100, unit: "%" },
                  { l: "Ambient temp", v: ambient, set: setAmbient, min: -10, max: 45, unit: "°C" },
                  { l: "Wash interval", v: washInterval, set: setWashInterval, min: 30, max: 200, unit: "cyc" },
                  { l: "Maintenance budget", v: maintenance, set: setMaintenance, min: 0, max: 100, unit: "%" },
                ].map(s => (
                  <div key={s.l}>
                    <div className="flex items-baseline justify-between mb-2">
                      <label className="text-xs text-muted-foreground uppercase tracking-wider font-mono">{s.l}</label>
                      <span className="text-sm font-semibold font-mono tabular-nums">{s.v}<span className="text-[10px] text-muted-foreground ml-1">{s.unit}</span></span>
                    </div>
                    <input type="range" min={s.min} max={s.max} value={s.v} onChange={e => s.set(+e.target.value)} className="w-full accent-primary" />
                  </div>
                ))}
              </div>
              <button className="w-full mt-6 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-gradient-signal text-primary-foreground text-sm font-semibold shadow-glow">
                <Play className="w-3.5 h-3.5" /> Run Simulation
              </button>
            </Panel>
          </Stagger>

          <Stagger delay={0.25}>
            <Panel className="lg:col-span-2">
              <PanelHeader title="RUL Trajectory under Scenario" subtitle="Baseline · Scenario · Worst-case (no intervention)" action={<FlaskConical className="w-4 h-4 text-muted-foreground" />} />
              <div className="h-96">
                <ResponsiveContainer>
                  <LineChart data={projected}>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="cycle" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line dataKey="baseline" stroke="var(--muted-foreground)" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="Baseline" />
                    <Line dataKey="scenario" stroke="var(--primary)" strokeWidth={2.5} dot={false} name="Scenario" />
                    <Line dataKey="aggressive" stroke="var(--danger)" strokeWidth={1.5} dot={false} name="No intervention" />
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
