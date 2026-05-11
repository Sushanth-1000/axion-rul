import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Panel, PanelHeader, Stagger, Kpi } from "@/components/ui-blocks";
import { getDriftSeries, MODEL_METRICS } from "@/lib/synthetic-data";
import { loadDriftData, loadModelData } from "@/lib/ops-api";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, AreaChart, Area,
} from "recharts";
import { Activity, Cpu, Database, GitBranch, Server, AlertCircle } from "lucide-react";

export const Route = createFileRoute("/monitoring")({
  component: Monitoring,
  head: () => ({ meta: [
    { title: "Model Monitoring · AXION/RUL" },
    { name: "description", content: "Inference latency, drift detection, retraining cadence, and infrastructure health." },
  ]}),
});

function Monitoring() {
  const [drift, setDrift] = useState(getDriftSeries());
  const [models, setModels] = useState(MODEL_METRICS);
  const latency = Array.from({ length: 60 }, (_, i) => ({
    t: i,
    p50: 22 + Math.sin(i * 0.4) * 3,
    p95: 48 + Math.sin(i * 0.3) * 6 + (i > 40 ? (i - 40) * 0.6 : 0),
    p99: 78 + Math.sin(i * 0.2) * 8 + (i > 40 ? (i - 40) * 0.9 : 0),
  }));

  useEffect(() => {
    let active = true;
    void (async () => {
      const [remoteDrift, remoteModels] = await Promise.all([loadDriftData(), loadModelData()]);
      if (!active) return;
      setDrift(remoteDrift);
      setModels(remoteModels.models);
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] px-6 py-8">
        <Stagger>
          <div className="mb-6">
            <div className="text-[11px] uppercase tracking-[0.25em] font-mono text-primary">MLOps</div>
            <h1 className="text-3xl font-semibold tracking-tight mt-1">Model Monitoring</h1>
            <p className="text-sm text-muted-foreground mt-1">Production health for the inference pipeline.</p>
          </div>
        </Stagger>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Stagger><Kpi label="Inferences (24h)" value="1.42M" tone="primary" icon={<Cpu className="w-4 h-4" />} delta="+8.2% vs avg" /></Stagger>
          <Stagger delay={0.05}><Kpi label="p99 Latency" value="89" unit="ms" tone="success" icon={<Activity className="w-4 h-4" />} /></Stagger>
          <Stagger delay={0.1}><Kpi label="PSI Drift" value="0.18" tone="warning" icon={<AlertCircle className="w-4 h-4" />} delta="threshold 0.20" /></Stagger>
          <Stagger delay={0.15}><Kpi label="Uptime (30d)" value="99.97" unit="%" tone="success" icon={<Server className="w-4 h-4" />} /></Stagger>
        </div>

        <div className="grid lg:grid-cols-2 gap-4 mb-6">
          <Stagger delay={0.15}>
            <Panel>
              <PanelHeader title="Inference Latency" subtitle="p50 / p95 / p99 (ms) · last 60 min" />
              <div className="h-64">
                <ResponsiveContainer>
                  <LineChart data={latency}>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="t" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <Line dataKey="p50" stroke="var(--success)" strokeWidth={1.5} dot={false} />
                    <Line dataKey="p95" stroke="var(--warning)" strokeWidth={1.5} dot={false} />
                    <Line dataKey="p99" stroke="var(--danger)" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>

          <Stagger delay={0.2}>
            <Panel>
              <PanelHeader title="Data Drift (PSI)" subtitle="30-day rolling · alert at 0.20" />
              <div className="h-64">
                <ResponsiveContainer>
                  <AreaChart data={drift}>
                    <defs>
                      <linearGradient id="dg" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="var(--warning)" stopOpacity={0.45} />
                        <stop offset="100%" stopColor="var(--warning)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="day" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <ReferenceLine y={0.2} stroke="var(--danger)" strokeDasharray="4 4" />
                    <Area dataKey="psi" stroke="var(--warning)" strokeWidth={2} fill="url(#dg)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          <Stagger delay={0.25}>
            <Panel className="lg:col-span-2">
              <PanelHeader title="Model Registry" subtitle="Active deployments and shadow candidates" />
              <table className="w-full text-sm">
                <thead className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">
                  <tr><th className="text-left py-2">Model</th><th className="text-right">Version</th><th className="text-right">Trained</th><th className="text-right">RMSE</th><th className="text-right">Status</th></tr>
                </thead>
                <tbody>
                  {models.map((m, i) => (
                    <tr key={m.name} className="border-t border-border">
                      <td className="py-2.5 text-xs font-medium">{m.name}</td>
                      <td className="text-right font-mono tabular-nums text-xs">v2.{4 - i}.{i}</td>
                      <td className="text-right font-mono text-xs text-muted-foreground">{i * 4 + 2}d ago</td>
                      <td className="text-right font-mono tabular-nums text-xs">{m.rmse}</td>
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
            </Panel>
          </Stagger>

          <Stagger delay={0.3}>
            <Panel>
              <PanelHeader title="Infrastructure" />
              <div className="space-y-3">
                {[
                  { i: Server, l: "Inference cluster", v: "12/12 nodes", t: "success" },
                  { i: Database, l: "Feature store", v: "47ms read p99", t: "success" },
                  { i: GitBranch, l: "Pipeline DAG", v: "all green", t: "success" },
                  { i: AlertCircle, l: "Drift alerts (24h)", v: "2 warnings", t: "warning" },
                ].map(r => (
                  <div key={r.l} className="flex items-center gap-3 p-2.5 rounded-md bg-surface/40 border border-border/40">
                    <r.i className={`w-4 h-4 ${r.t === "success" ? "text-success" : "text-warning"}`} />
                    <div className="text-xs flex-1">{r.l}</div>
                    <div className="text-xs font-mono text-muted-foreground">{r.v}</div>
                  </div>
                ))}
              </div>
            </Panel>
          </Stagger>
        </div>
      </div>
    </AppShell>
  );
}
