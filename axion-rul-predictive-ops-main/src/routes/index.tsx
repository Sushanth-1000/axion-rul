import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { ArrowRight, Activity, Brain, Shield, Gauge, LineChart, Zap, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Panel, Stagger } from "@/components/ui-blocks";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
} from "recharts";
import { generateSensorHistory, generateFleet } from "@/lib/synthetic-data";
import { loadAssetData, loadFleetData } from "@/lib/ops-api";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "AXION/RUL — Predictive Maintenance for Turbine Fleets" },
      { name: "description", content: "Industrial AI for turbine RUL forecasting, anomaly detection, and explainable maintenance decisions." },
      { property: "og:title", content: "AXION/RUL — Predictive Maintenance Platform" },
      { property: "og:description", content: "End-to-end industrial AI for aerospace turbine fleets." },
    ],
  }),
});

function Landing() {
  const fallbackFleet = generateFleet(8, 11);
  const [fleet, setFleet] = useState(fallbackFleet);
  const [series, setSeries] = useState(() => generateSensorHistory(fallbackFleet[2], 80));

  useEffect(() => {
    let active = true;
    void (async () => {
      const remoteFleet = await loadFleetData(fallbackFleet);
      if (!active) return;
      setFleet(remoteFleet);
      const targetAsset = remoteFleet[2] ?? remoteFleet[0];
      if (!targetAsset) return;
      const remoteAsset = await loadAssetData(targetAsset.id, remoteFleet);
      if (active) {
        setSeries(remoteAsset.series.slice(-80));
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  return (
    <AppShell>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero pointer-events-none" />
        <div className="absolute inset-0 grid-fade-mask pointer-events-none"
          style={{ backgroundImage: "linear-gradient(var(--grid) 1px, transparent 1px), linear-gradient(90deg, var(--grid) 1px, transparent 1px)", backgroundSize: "64px 64px" }} />
        <div className="relative mx-auto max-w-[1600px] px-6 pt-20 pb-24">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <Stagger>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface/60 backdrop-blur text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-6">
                  <span className="w-1.5 h-1.5 rounded-full bg-success live-dot" />
                  NASA C-MAPSS · ISO 27001 · Production-grade
                </div>
              </Stagger>
              <Stagger delay={0.05}>
                <h1 className="text-5xl md:text-7xl font-semibold tracking-[-0.04em] leading-[0.95]">
                  Predict turbine failure
                  <br />
                  <span className="text-gradient">before it predicts itself.</span>
                </h1>
              </Stagger>
              <Stagger delay={0.12}>
                <p className="mt-6 text-lg text-muted-foreground max-w-xl leading-relaxed">
                  AXION/RUL is the industrial AI platform engineered for aerospace and energy operators.
                  Stream telemetry, forecast remaining useful life, and ground every maintenance decision
                  in explainable, auditable ML — across your entire fleet.
                </p>
              </Stagger>
              <Stagger delay={0.2}>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/fleet" className="group inline-flex items-center gap-2 px-5 py-3 rounded-md bg-gradient-signal text-primary-foreground text-sm font-semibold tracking-tight shadow-glow hover:opacity-95 transition">
                    Open Fleet Dashboard
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
                  </Link>
                  <Link to="/ingest" className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-border bg-surface/60 backdrop-blur text-sm font-semibold hover:bg-surface transition">
                    Ingest Telemetry
                  </Link>
                  <Link to="/demo" className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-border bg-danger/20 text-danger backdrop-blur text-sm font-semibold hover:bg-danger/10 transition">
                    ▶ 15s Demo Simulation
                  </Link>
                </div>
              </Stagger>
              <Stagger delay={0.3}>
                <dl className="mt-12 grid grid-cols-3 gap-6 max-w-xl">
                  {[
                    { v: "37%", l: "Unplanned downtime ↓" },
                    { v: "12.1", l: "RMSE on RUL forecast" },
                    { v: "<90ms", l: "Inference latency" },
                  ].map((s) => (
                    <div key={s.l}>
                      <dt className="text-3xl font-semibold tabular-nums tracking-tight text-gradient">{s.v}</dt>
                      <dd className="text-xs text-muted-foreground mt-1 leading-snug">{s.l}</dd>
                    </div>
                  ))}
                </dl>
              </Stagger>
            </div>

            {/* HERO PANEL */}
            <div className="lg:col-span-5">
              <Stagger delay={0.15}>
                <Panel glow className="p-6 scanline">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground font-mono">Live Telemetry</div>
                      <div className="text-sm font-semibold mt-0.5">{fleet[2].id} · {fleet[2].model}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] uppercase font-mono text-muted-foreground">RUL Forecast</div>
                      <div className="text-2xl font-semibold tabular-nums text-primary">{fleet[2].rul} <span className="text-xs text-muted-foreground">cycles</span></div>
                    </div>
                  </div>
                  <div className="h-48">
                    <ResponsiveContainer>
                      <AreaChart data={series}>
                        <defs>
                          <linearGradient id="hg" x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.5} />
                            <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="cycle" hide />
                        <YAxis hide domain={["auto", "auto"]} />
                        <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                        <Area dataKey="egt" stroke="var(--primary)" strokeWidth={2} fill="url(#hg)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-4 gap-3 mt-4 pt-4 border-t border-border">
                    {[
                      { l: "EGT", v: `${fleet[2].egt.toFixed(0)}°C`, t: "warning" },
                      { l: "Vib", v: fleet[2].vibration.toFixed(2), t: "primary" },
                      { l: "Oil", v: `${fleet[2].oilPressure.toFixed(0)}psi`, t: "default" },
                      { l: "Health", v: `${fleet[2].health}%`, t: "success" },
                    ].map((m) => (
                      <div key={m.l}>
                        <div className="text-[9px] uppercase tracking-widest font-mono text-muted-foreground">{m.l}</div>
                        <div className="text-sm font-semibold font-mono tabular-nums mt-0.5">{m.v}</div>
                      </div>
                    ))}
                  </div>
                </Panel>
              </Stagger>
            </div>
          </div>
        </div>
      </section>

      {/* CAPABILITY GRID */}
      <section className="relative">
        <div className="mx-auto max-w-[1600px] px-6 py-20">
          <Stagger>
            <div className="max-w-2xl mb-12">
              <div className="text-[11px] uppercase tracking-[0.25em] font-mono text-primary">Pipeline</div>
              <h2 className="mt-3 text-4xl font-semibold tracking-tight">From raw sensor stream to maintenance decision.</h2>
              <p className="mt-3 text-muted-foreground">Eight pipeline stages, one platform. Built on the same workflow used to validate against the NASA C-MAPSS turbofan benchmark.</p>
            </div>
          </Stagger>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { i: Activity, t: "Stream Ingestion", d: "ARINC, MQTT, OPC-UA, CSV bulk." },
              { i: Gauge, t: "Cleaning & Features", d: "Imputation, scaling, sliding windows." },
              { i: Brain, t: "RUL & Risk Models", d: "XGBoost, LSTM, Transformer ensemble." },
              { i: LineChart, t: "Explainability", d: "SHAP, feature attribution, confidence." },
              { i: Shield, t: "Anomaly Detection", d: "Isolation Forest + reconstruction error." },
              { i: Zap, t: "Real-time Scoring", d: "<90ms p99 inference at the edge." },
              { i: CheckCircle2, t: "Decision Support", d: "Action ranking, root-cause linking." },
              { i: Activity, t: "Drift Monitoring", d: "PSI, KL-divergence, retraining hooks." },
            ].map((c, i) => (
              <Stagger key={c.t} delay={i * 0.04}>
                <Panel className="hover:border-primary/40 transition-all hover:-translate-y-0.5 duration-300">
                  <div className="w-9 h-9 rounded-md bg-gradient-metal border border-border grid place-items-center mb-3">
                    <c.i className="w-4 h-4 text-primary" />
                  </div>
                  <div className="text-sm font-semibold">{c.t}</div>
                  <div className="text-xs text-muted-foreground mt-1">{c.d}</div>
                </Panel>
              </Stagger>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative">
        <div className="mx-auto max-w-[1600px] px-6 pb-24">
          <Panel className="p-12 text-center bg-gradient-hero">
            <h3 className="text-3xl md:text-4xl font-semibold tracking-tight max-w-2xl mx-auto">Built for engineers who own the consequences.</h3>
            <p className="mt-3 text-muted-foreground max-w-xl mx-auto">Audit-ready predictions. Explainable models. Operational at the gate.</p>
            <Link to="/fleet" className="mt-8 inline-flex items-center gap-2 px-5 py-3 rounded-md bg-gradient-signal text-primary-foreground text-sm font-semibold shadow-glow">
              Launch Platform <ArrowRight className="w-4 h-4" />
            </Link>
          </Panel>
        </div>
      </section>
    </AppShell>
  );
}
