import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { AppShell } from "@/components/app-shell";
import { Panel, PanelHeader, Stagger, RiskBadge, Kpi } from "@/components/ui-blocks";
import { generateFleet } from "@/lib/synthetic-data";
import { AlertTriangle, Wrench, Clock, ArrowRight, Bell, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/alerts")({
  component: Alerts,
  head: () => ({ meta: [
    { title: "Alerts & Recommendations · AXION/RUL" },
    { name: "description", content: "Prioritized maintenance alerts, recommended actions, and operational impact across the fleet." },
  ]}),
});

function Alerts() {
  const fleet = useMemo(() => generateFleet(28, 42), []);
  const alerts = fleet.filter(a => a.risk === "critical" || a.risk === "warning");
  const stats = {
    open: alerts.length,
    crit: fleet.filter(a => a.risk === "critical").length,
    avgWindow: 24,
    actioned: 47,
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] px-6 py-8">
        <Stagger>
          <div className="mb-6">
            <div className="text-[11px] uppercase tracking-[0.25em] font-mono text-warning">Operations</div>
            <h1 className="text-3xl font-semibold tracking-tight mt-1">Alerts & Maintenance</h1>
            <p className="text-sm text-muted-foreground mt-1">Auto-prioritized by failure probability × operational impact.</p>
          </div>
        </Stagger>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Stagger><Kpi label="Open Alerts" value={stats.open} tone="warning" icon={<Bell className="w-4 h-4" />} /></Stagger>
          <Stagger delay={0.05}><Kpi label="Critical" value={stats.crit} tone="danger" icon={<AlertTriangle className="w-4 h-4" />} /></Stagger>
          <Stagger delay={0.1}><Kpi label="Avg Lead Time" value={stats.avgWindow} unit="days" tone="primary" icon={<Clock className="w-4 h-4" />} /></Stagger>
          <Stagger delay={0.15}><Kpi label="Actioned (30d)" value={stats.actioned} tone="success" icon={<ShieldCheck className="w-4 h-4" />} /></Stagger>
        </div>

        <Stagger delay={0.2}>
          <Panel className="p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Active Maintenance Queue</div>
                <div className="text-xs text-muted-foreground">{alerts.length} engines requiring action</div>
              </div>
            </div>
            <div className="divide-y divide-border">
              {alerts.map((a, i) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="px-5 py-4 flex items-center gap-5 hover:bg-surface/40 transition group"
                >
                  <div className={`w-10 h-10 rounded-md grid place-items-center shrink-0 ${a.risk === "critical" ? "bg-danger/15 text-danger" : "bg-warning/15 text-warning"}`}>
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div className="min-w-[140px]">
                    <div className="font-mono text-sm font-semibold">{a.id}</div>
                    <div className="text-[11px] text-muted-foreground">{a.model}</div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm">{a.rootCause}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{a.recommendation}</div>
                  </div>
                  <div className="text-right hidden md:block">
                    <div className="text-[10px] uppercase font-mono text-muted-foreground">RUL</div>
                    <div className="font-mono text-lg font-semibold tabular-nums text-primary">{a.rul}<span className="text-[10px] text-muted-foreground ml-1">cyc</span></div>
                  </div>
                  <div className="text-right hidden md:block">
                    <div className="text-[10px] uppercase font-mono text-muted-foreground">Failure P</div>
                    <div className="font-mono text-sm font-semibold tabular-nums">{(a.failureProb * 100).toFixed(0)}%</div>
                  </div>
                  <RiskBadge risk={a.risk} />
                  <Link to="/asset/$assetId" params={{ assetId: a.id }} className="opacity-60 group-hover:opacity-100 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border text-xs hover:border-primary/40 transition">
                    Inspect <ArrowRight className="w-3 h-3" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </Panel>
        </Stagger>

        <div className="grid lg:grid-cols-3 gap-4 mt-6">
          <Stagger delay={0.3}>
            <Panel>
              <PanelHeader title="Maintenance Impact (forecast)" />
              <div className="space-y-3">
                {[
                  { l: "Avoided unscheduled removals", v: "23", u: "/quarter" },
                  { l: "Cost saved", v: "£4.7M", u: "" },
                  { l: "Asset availability", v: "+2.4", u: "%" },
                ].map(k => (
                  <div key={k.l} className="flex items-baseline justify-between border-b border-border/40 pb-2">
                    <span className="text-xs text-muted-foreground">{k.l}</span>
                    <span className="font-semibold tabular-nums font-mono">{k.v}<span className="text-xs text-muted-foreground ml-1">{k.u}</span></span>
                  </div>
                ))}
              </div>
            </Panel>
          </Stagger>
          <Stagger delay={0.35}>
            <Panel>
              <PanelHeader title="Action Catalog" />
              <div className="space-y-2">
                {["Borescope inspection", "HPT module swap", "Engine wash", "Bearing replacement", "Derate review"].map(a => (
                  <div key={a} className="flex items-center gap-2 p-2 rounded-md bg-surface/40 border border-border/40 text-xs">
                    <Wrench className="w-3.5 h-3.5 text-primary" /> {a}
                  </div>
                ))}
              </div>
            </Panel>
          </Stagger>
          <Stagger delay={0.4}>
            <Panel>
              <PanelHeader title="Alert Routing" />
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1.5"><span className="text-muted-foreground">Slack #ops-aero</span><span className="text-success">connected</span></div>
                <div className="flex items-center justify-between py-1.5"><span className="text-muted-foreground">PagerDuty Critical</span><span className="text-success">connected</span></div>
                <div className="flex items-center justify-between py-1.5"><span className="text-muted-foreground">SAP PM Work Order</span><span className="text-success">auto-create</span></div>
                <div className="flex items-center justify-between py-1.5"><span className="text-muted-foreground">Email distribution</span><span className="text-muted-foreground">12 recipients</span></div>
              </div>
            </Panel>
          </Stagger>
        </div>
      </div>
    </AppShell>
  );
}
