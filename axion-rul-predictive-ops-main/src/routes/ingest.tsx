import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AppShell } from "@/components/app-shell";
import { Panel, PanelHeader, Stagger } from "@/components/ui-blocks";
import { Upload, FileCheck2, CheckCircle2, AlertCircle, Database, Cloud, Workflow } from "lucide-react";

export const Route = createFileRoute("/ingest")({
  component: Ingest,
  head: () => ({ meta: [
    { title: "Ingest Telemetry · AXION/RUL" },
    { name: "description", content: "Upload turbine telemetry — CSV, Parquet, MQTT, OPC-UA. Validation, schema mapping, and feature engineering." },
  ]}),
});

const STAGES = [
  "Uploading bytes",
  "Schema validation",
  "Missing-value imputation",
  "Outlier removal (IQR + Z-score)",
  "Min-max scaling",
  "Sliding window 30c",
  "Feature engineering",
  "Inference batch",
];

function Ingest() {
  const [stage, setStage] = useState(-1);
  const [file, setFile] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const start = () => {
    setFile("turbofan_FD001_test.csv · 4.2 MB · 13,096 rows");
    setStage(0);
    setDone(false);
    let i = 0;
    const tick = () => {
      i++;
      setStage(i);
      if (i < STAGES.length) setTimeout(tick, 380);
      else setDone(true);
    };
    setTimeout(tick, 380);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] px-6 py-8">
        <Stagger>
          <div className="mb-6">
            <div className="text-[11px] uppercase tracking-[0.25em] font-mono text-primary">Data Layer</div>
            <h1 className="text-3xl font-semibold tracking-tight mt-1">Telemetry Ingestion</h1>
            <p className="text-sm text-muted-foreground mt-1">Upload, validate, and stream sensor data into the inference pipeline.</p>
          </div>
        </Stagger>

        <div className="grid lg:grid-cols-3 gap-4 mb-6">
          {[
            { i: Upload, t: "CSV / Parquet", d: "Bulk historical batches up to 10GB", c: "primary" },
            { i: Cloud, t: "MQTT / Kafka", d: "Streaming gate-side telemetry", c: "default" },
            { i: Workflow, t: "OPC-UA / ARINC 429", d: "Direct ground-station bridge", c: "default" },
          ].map((c, i) => (
            <Stagger key={c.t} delay={i * 0.05}>
              <Panel className="hover:border-primary/40 transition cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-md bg-gradient-metal border border-border grid place-items-center">
                    <c.i className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{c.t}</div>
                    <div className="text-xs text-muted-foreground">{c.d}</div>
                  </div>
                </div>
              </Panel>
            </Stagger>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <Stagger delay={0.15}>
            <Panel className="p-0 overflow-hidden">
              <PanelHeader title="Drag & Drop Upload" subtitle="CSV with NASA C-MAPSS schema auto-detected" />
              <div className="m-5 mt-0">
                <div className="border-2 border-dashed border-border rounded-xl p-12 text-center bg-surface/40 hover:border-primary/40 transition cursor-pointer" onClick={start}>
                  <div className="mx-auto w-14 h-14 rounded-full bg-gradient-signal grid place-items-center mb-4 shadow-glow">
                    <Upload className="w-6 h-6 text-primary-foreground" />
                  </div>
                  <div className="text-sm font-semibold">Drop telemetry file here</div>
                  <div className="text-xs text-muted-foreground mt-1">or click to use the demo C-MAPSS FD001 dataset</div>
                </div>
                {file && (
                  <div className="mt-4 p-3 rounded-md bg-surface border border-border flex items-center gap-3">
                    <FileCheck2 className="w-4 h-4 text-success" />
                    <span className="text-xs font-mono">{file}</span>
                  </div>
                )}
              </div>
            </Panel>
          </Stagger>

          <Stagger delay={0.2}>
            <Panel>
              <PanelHeader title="Pipeline Execution" subtitle="Real-time stage tracking" action={done && <span className="text-[10px] font-mono text-success uppercase tracking-widest">complete</span>} />
              <div className="space-y-2">
                {STAGES.map((s, i) => {
                  const active = stage === i;
                  const complete = stage > i;
                  return (
                    <motion.div
                      key={s}
                      initial={{ opacity: 0.4 }}
                      animate={{ opacity: active || complete ? 1 : 0.4 }}
                      className={`flex items-center gap-3 p-2.5 rounded-md border ${active ? "bg-primary/10 border-primary/40" : complete ? "bg-success/5 border-success/20" : "bg-surface/40 border-border"}`}
                    >
                      <div className="w-6 h-6 rounded grid place-items-center shrink-0">
                        {complete ? <CheckCircle2 className="w-4 h-4 text-success" />
                          : active ? <span className="w-2 h-2 rounded-full bg-primary pulse-dot" />
                          : <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/40" />}
                      </div>
                      <span className="text-xs font-mono flex-1">{s}</span>
                      {active && <span className="text-[10px] font-mono text-primary">running…</span>}
                      {complete && <span className="text-[10px] font-mono text-muted-foreground tabular-nums">{(i * 47 + 12)}ms</span>}
                    </motion.div>
                  );
                })}
              </div>

              <AnimatePresence>
                {done && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 p-3 rounded-md bg-success/10 border border-success/30 flex items-start gap-3">
                    <Database className="w-4 h-4 text-success mt-0.5" />
                    <div className="text-xs">
                      <div className="font-semibold">13,096 records ingested · 100 engines updated</div>
                      <div className="text-muted-foreground mt-0.5">Predictions refreshed · 4 new alerts generated</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </Panel>
          </Stagger>
        </div>

        <Stagger delay={0.3}>
          <Panel className="mt-6">
            <PanelHeader title="Schema Mapping" subtitle="Detected from headers — adjust if needed" />
            <div className="grid md:grid-cols-2 gap-x-8 gap-y-2">
              {[
                ["unit_number", "Asset ID"],
                ["time_in_cycles", "Cycle Index"],
                ["op_setting_1..3", "Operating Conditions"],
                ["sensor_1..21", "Sensor Channels"],
                ["egt", "Exhaust Gas Temp"],
                ["vibration", "Vibration RMS"],
                ["oil_pressure", "Oil Pressure"],
                ["fuel_flow", "Fuel Flow"],
              ].map(([src, tgt]) => (
                <div key={src} className="flex items-center gap-3 py-1.5 border-b border-border/40">
                  <span className="text-xs font-mono text-muted-foreground flex-1">{src}</span>
                  <span className="text-muted-foreground">→</span>
                  <span className="text-xs font-mono text-primary flex-1 text-right">{tgt}</span>
                  <CheckCircle2 className="w-3 h-3 text-success" />
                </div>
              ))}
            </div>
          </Panel>
        </Stagger>
      </div>
    </AppShell>
  );
}
