import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Panel, PanelHeader, Kpi, Stagger, RiskBadge } from "@/components/ui-blocks";
import { generateFleet, generateSensorHistory, FEATURE_IMPORTANCE } from "@/lib/synthetic-data";
import { loadAssetData } from "@/lib/ops-api";
import {
  ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  ComposedChart, Scatter, ReferenceLine, BarChart, Bar,
} from "recharts";
import { ArrowLeft, Download, Wrench, AlertTriangle, Gauge, Thermometer, Activity, Droplet } from "lucide-react";

export const Route = createFileRoute("/asset/$assetId")({
  component: AssetDetail,
  head: ({ params }) => ({ meta: [
    { title: `${params.assetId} · Asset Detail · AXION/RUL` },
    { name: "description", content: `Health, RUL forecast, root cause and recommended actions for ${params.assetId}.` },
  ]}),
});

function AssetDetail() {
  const { assetId } = Route.useParams();
  const fallbackFleet = useMemo(() => generateFleet(28, 42), []);
  const fallbackAsset = fallbackFleet.find((entry) => entry.id === assetId) || fallbackFleet[0];
  const fallbackSeries = useMemo(() => generateSensorHistory(fallbackAsset, 140), [fallbackAsset]);
  const [asset, setAsset] = useState(fallbackAsset);
  const [series, setSeries] = useState(fallbackSeries);

  useEffect(() => {
    let active = true;
    void loadAssetData(assetId, fallbackFleet).then((payload) => {
      if (!active) return;
      setAsset(payload.asset);
      setSeries(payload.series);
    });
    return () => {
      active = false;
    };
  }, [assetId, fallbackFleet]);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] px-6 py-8">
        <Link to="/fleet" className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground mb-4"><ArrowLeft className="w-3 h-3" /> Back to Fleet</Link>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-semibold tracking-tight font-mono">{asset.id}</h1>
              <RiskBadge risk={asset.risk} />
            </div>
            <p className="text-sm text-muted-foreground mt-1">{asset.model} · S/N {asset.serial} · {asset.fleet} fleet · {asset.location}</p>
          </div>
          <div className="flex gap-2">
            <button className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-border bg-surface text-sm hover:bg-surface-elevated transition"><Download className="w-3.5 h-3.5" /> Export Report</button>
            <button className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-gradient-signal text-primary-foreground text-sm font-semibold shadow-glow"><Wrench className="w-3.5 h-3.5" /> Schedule Maintenance</button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <Stagger><Kpi label="Health Score" value={asset.health} unit="/100" tone={asset.health > 70 ? "success" : asset.health > 40 ? "warning" : "danger"} /></Stagger>
          <Stagger delay={0.05}><Kpi label="Predicted RUL" value={asset.rul} unit="cycles" tone="primary" delta="±18 95% CI" /></Stagger>
          <Stagger delay={0.1}><Kpi label="Failure Prob (50c)" value={`${(asset.failureProb * 100).toFixed(1)}%`} tone={asset.failureProb > 0.6 ? "danger" : "warning"} /></Stagger>
          <Stagger delay={0.15}><Kpi label="Cycles Total" value={asset.cycles} unit="" delta={`Last svc ${asset.lastService}`} /></Stagger>
          <Stagger delay={0.2}><Kpi label="EGT" value={asset.egt.toFixed(0)} unit="°C" tone="warning" icon={<Thermometer className="w-4 h-4" />} /></Stagger>
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mb-6">
          <Stagger delay={0.1}>
            <Panel className="lg:col-span-2">
              <PanelHeader title="RUL Forecast with Confidence Bands" subtitle="Cycles remaining · 95% prediction interval" action={<span className="text-[10px] font-mono text-muted-foreground">model: Transformer-T</span>} />
              <div className="h-72">
                <ResponsiveContainer>
                  <ComposedChart data={series}>
                    <defs>
                      <linearGradient id="bg" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="cycle" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <Area dataKey="rulHigh" stroke="transparent" fill="url(#bg)" />
                    <Area dataKey="rulLow" stroke="transparent" fill="var(--background)" />
                    <Line dataKey="rul" stroke="var(--primary)" strokeWidth={2.5} dot={false} />
                    <ReferenceLine y={40} stroke="var(--danger)" strokeDasharray="4 4" label={{ value: "critical", fill: "var(--danger)", fontSize: 10, position: "right" }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
          <Stagger delay={0.15}>
            <Panel>
              <PanelHeader title="Failure Probability" subtitle="Survival curve · 200 cycles" />
              <div className="h-72">
                <ResponsiveContainer>
                  <AreaChart data={series}>
                    <defs>
                      <linearGradient id="fg" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="var(--danger)" stopOpacity={0.6} />
                        <stop offset="100%" stopColor="var(--danger)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="cycle" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" domain={[0, 1]} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <Area dataKey="failureProb" stroke="var(--danger)" strokeWidth={2} fill="url(#fg)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mb-6">
          <Stagger delay={0.2}>
            <Panel className="lg:col-span-2">
              <PanelHeader title="Sensor Trends with Anomaly Overlay" subtitle="EGT · Vibration · anomalies highlighted" />
              <div className="h-64">
                <ResponsiveContainer>
                  <ComposedChart data={series}>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="cycle" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis yAxisId="L" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis yAxisId="R" orientation="right" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <Line yAxisId="L" dataKey="egt" stroke="var(--warning)" strokeWidth={1.8} dot={false} name="EGT °C" />
                    <Line yAxisId="R" dataKey="vibration" stroke="var(--primary)" strokeWidth={1.8} dot={false} name="Vibration mm/s" />
                    <Scatter yAxisId="R" dataKey="anomaly" fill="var(--danger)" shape="circle" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
          <Stagger delay={0.25}>
            <Panel>
              <PanelHeader title="Decision Support" subtitle="Auto-generated by ensemble" />
              <div className="space-y-4">
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground mb-1.5">Likely Root Cause</div>
                  <div className="flex items-center gap-2 p-3 rounded-md bg-warning/10 border border-warning/30">
                    <AlertTriangle className="w-4 h-4 text-warning shrink-0" />
                    <span className="text-sm">{asset.rootCause}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground mb-1.5">Recommended Action</div>
                  <div className="p-3 rounded-md bg-primary/10 border border-primary/30 text-sm">{asset.recommendation}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground mb-1.5">Top Contributing Signals</div>
                  <div className="space-y-1.5">
                    {FEATURE_IMPORTANCE.slice(0, 4).map(f => (
                      <div key={f.feature} className="flex items-center gap-2 text-xs">
                        <span className="text-muted-foreground flex-1 truncate">{f.feature}</span>
                        <div className="w-20 h-1 bg-surface rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-signal" style={{ width: `${f.value * 300}%` }} />
                        </div>
                        <span className="font-mono tabular-nums w-10 text-right">{(f.value * 100).toFixed(1)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Panel>
          </Stagger>
        </div>

        <div className="grid lg:grid-cols-4 gap-4">
          {[
            { l: "Oil Pressure", v: asset.oilPressure.toFixed(1), u: "psi", k: "oilPressure", c: "var(--chart-3)", i: Droplet },
            { l: "Fuel Flow", v: asset.fuelFlow.toFixed(0), u: "pph", k: "fuelFlow", c: "var(--chart-2)", i: Activity },
            { l: "Thrust", v: asset.thrust.toFixed(1), u: "%", k: "thrust", c: "var(--chart-5)", i: Gauge },
            { l: "Vibration", v: asset.vibration.toFixed(2), u: "mm/s", k: "vibration", c: "var(--primary)", i: Activity },
          ].map((s, i) => (
            <Stagger key={s.l} delay={0.3 + i * 0.05}>
              <Panel>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground">{s.l}</div>
                    <div className="text-2xl font-semibold tabular-nums font-mono mt-0.5">{s.v}<span className="text-xs text-muted-foreground ml-1">{s.u}</span></div>
                  </div>
                  <s.i className="w-4 h-4 text-muted-foreground" />
                </div>
                <div className="h-16 -mx-2">
                  <ResponsiveContainer>
                    <AreaChart data={series.slice(-40)}>
                      <Area dataKey={s.k} stroke={s.c} strokeWidth={1.5} fill={s.c} fillOpacity={0.15} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Panel>
            </Stagger>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
