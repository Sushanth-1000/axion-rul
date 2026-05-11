import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Panel, PanelHeader, Kpi, Stagger } from "@/components/ui-blocks";
import { generateFleet, generateDemoSensorHistory, FEATURE_IMPORTANCE } from "@/lib/synthetic-data";
import {
  ResponsiveContainer, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
  ComposedChart, Scatter, ReferenceLine
} from "recharts";
import { ArrowLeft, AlertTriangle, Activity, Thermometer } from "lucide-react";

export const Route = createFileRoute("/demo")({
  component: DemoSimulation,
  head: () => ({ meta: [
    { title: "Demo Simulation · AXION/RUL" },
  ]}),
});

function DemoSimulation() {
  const fleet = useMemo(() => generateFleet(1, 42), []);
  const asset = fleet[0];
  const fullSeries = useMemo(() => generateDemoSensorHistory(asset, 100), [asset]);
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (!isPlaying || currentIndex >= fullSeries.length - 1) return;
    
    // 15 seconds for 100 points = 150ms per tick
    const timer = setInterval(() => {
      setCurrentIndex(prev => {
        if (prev >= fullSeries.length - 1) {
          clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 150);
    
    return () => clearInterval(timer);
  }, [isPlaying, currentIndex, fullSeries.length]);

  const visibleSeries = fullSeries.slice(0, currentIndex + 1);
  const currentPoint = visibleSeries[visibleSeries.length - 1];
  
  // Dynamic feature importance shift based on degradation
  const isFailing = currentPoint.rul < 20;
  const currentFeatures = isFailing ? [
    { feature: "Vibration RMS (2N)", value: 0.385, direction: "negative" as const },
    { feature: "EGT margin trend", value: 0.210, direction: "negative" as const },
    { feature: "Oil ΔP rate", value: 0.180, direction: "negative" as const },
    { feature: "Thrust derate %", value: 0.115, direction: "positive" as const },
  ] : FEATURE_IMPORTANCE.slice(0, 4);

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <Stagger>
            <div>
              <Link to="/" className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground mb-4"><ArrowLeft className="w-3 h-3" /> Back to Home</Link>
              <div className="flex items-center gap-3">
                <div className="text-[11px] uppercase tracking-[0.25em] font-mono text-primary flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-danger live-dot" />
                  Live Simulation
                </div>
              </div>
              <h1 className="text-3xl font-semibold tracking-tight mt-1">Accelerated Failure Detection Demo</h1>
              <p className="text-sm text-muted-foreground mt-1">15-second simulation demonstrating RUL crash, anomaly scatter, and dynamic explainability.</p>
            </div>
          </Stagger>
          <div className="flex gap-2">
             <button onClick={() => { setCurrentIndex(0); setIsPlaying(true); }} className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-border bg-surface text-sm hover:bg-surface-elevated transition">Restart Demo</button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Stagger><Kpi label="Current RUL" value={currentPoint.rul} unit="cycles" tone={currentPoint.rul > 40 ? "success" : currentPoint.rul > 20 ? "warning" : "danger"} /></Stagger>
          <Stagger delay={0.05}><Kpi label="Failure Probability" value={`${(currentPoint.failureProb * 100).toFixed(1)}%`} tone={currentPoint.failureProb > 0.6 ? "danger" : "warning"} /></Stagger>
          <Stagger delay={0.1}><Kpi label="EGT" value={currentPoint.egt.toFixed(0)} unit="°C" tone={currentPoint.egt > 800 ? "danger" : "warning"} icon={<Thermometer className="w-4 h-4" />} /></Stagger>
          <Stagger delay={0.15}><Kpi label="Vibration" value={currentPoint.vibration.toFixed(2)} unit="mm/s" tone={currentPoint.vibration > 1.8 ? "danger" : "primary"} icon={<Activity className="w-4 h-4" />} /></Stagger>
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mb-6">
          <Stagger delay={0.1}>
            <Panel className="lg:col-span-2">
              <PanelHeader title="RUL Forecast Crashing" subtitle="Remaining cycles dropping rapidly to zero" />
              <div className="h-72">
                <ResponsiveContainer>
                  <ComposedChart data={visibleSeries}>
                    <defs>
                      <linearGradient id="bg" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="var(--danger)" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="var(--danger)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="cycle" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" domain={['dataMin', 'dataMax']} type="number" />
                    <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" domain={[0, 80]} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <Area dataKey="rulHigh" stroke="transparent" fill="url(#bg)" isAnimationActive={false} />
                    <Area dataKey="rulLow" stroke="transparent" fill="var(--background)" isAnimationActive={false} />
                    <Line dataKey="rul" stroke={isFailing ? "var(--danger)" : "var(--primary)"} strokeWidth={2.5} dot={false} isAnimationActive={false} />
                    <ReferenceLine y={20} stroke="var(--danger)" strokeDasharray="4 4" label={{ value: "critical threshold", fill: "var(--danger)", fontSize: 10, position: "right" }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
          <Stagger delay={0.15}>
            <Panel>
              <PanelHeader title="Failure Probability" subtitle="Surging towards 100%" />
              <div className="h-72">
                <ResponsiveContainer>
                  <AreaChart data={visibleSeries}>
                    <defs>
                      <linearGradient id="fg" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="var(--danger)" stopOpacity={0.6} />
                        <stop offset="100%" stopColor="var(--danger)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="cycle" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" domain={['dataMin', 'dataMax']} type="number" />
                    <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" domain={[0, 1]} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <Area dataKey="failureProb" stroke="var(--danger)" strokeWidth={2} fill="url(#fg)" isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mb-6">
          <Stagger delay={0.2}>
            <Panel className="lg:col-span-2">
              <PanelHeader title="Live Anomaly Detection Overlay" subtitle="Vibration spikes trigger anomaly markers" />
              <div className="h-64">
                <ResponsiveContainer>
                  <ComposedChart data={visibleSeries}>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="cycle" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" domain={['dataMin', 'dataMax']} type="number" />
                    <YAxis yAxisId="L" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" domain={[700, 1000]} />
                    <YAxis yAxisId="R" orientation="right" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" domain={[0, 4]} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                    <Line yAxisId="L" dataKey="egt" stroke="var(--warning)" strokeWidth={1.8} dot={false} name="EGT °C" isAnimationActive={false} />
                    <Line yAxisId="R" dataKey="vibration" stroke="var(--primary)" strokeWidth={1.8} dot={false} name="Vibration mm/s" isAnimationActive={false} />
                    <Scatter yAxisId="R" dataKey="anomaly" fill="var(--danger)" shape="circle" isAnimationActive={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
          <Stagger delay={0.25}>
            <Panel>
              <PanelHeader title="Explainability" subtitle="Dynamic Feature Importance" />
              <div className="space-y-4">
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground mb-1.5">System Status</div>
                  {isFailing ? (
                    <div className="flex items-center gap-2 p-3 rounded-md bg-danger/10 border border-danger/30 text-danger animate-pulse">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span className="text-sm font-semibold">Critical Failure Imminent. Shutdown recommended.</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 p-3 rounded-md bg-success/10 border border-success/30 text-success">
                      <Activity className="w-4 h-4 shrink-0" />
                      <span className="text-sm font-semibold">Normal operation. Monitoring telemetry.</span>
                    </div>
                  )}
                </div>
                
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-mono text-muted-foreground mb-1.5">Top Contributing Signals</div>
                  <div className="space-y-1.5 transition-all duration-500">
                    {currentFeatures.map(f => (
                      <div key={f.feature} className="flex items-center gap-2 text-xs">
                        <span className="text-muted-foreground flex-1 truncate">{f.feature}</span>
                        <div className="w-20 h-1 bg-surface rounded-full overflow-hidden">
                          <div className={`h-full ${isFailing && f.feature.includes("Vibration") ? "bg-danger" : "bg-gradient-signal"}`} style={{ width: `${f.value * 300}%` }} />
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

      </div>
    </AppShell>
  );
}
