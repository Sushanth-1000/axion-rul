import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { AppShell } from "@/components/app-shell";
import { Panel, PanelHeader, Kpi, Stagger, RiskBadge } from "@/components/ui-blocks";
import { generateFleet, type RiskLevel } from "@/lib/synthetic-data";
import { loadFleetData } from "@/lib/ops-api";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis,
} from "recharts";
import { Plane, AlertTriangle, Activity, Wrench, Search, Filter } from "lucide-react";

export const Route = createFileRoute("/fleet")({
  component: Fleet,
  head: () => ({ meta: [
    { title: "Fleet Overview · AXION/RUL" },
    { name: "description", content: "Real-time health, RUL forecasts, and risk distribution across the entire turbine fleet." },
  ]}),
});

function Fleet() {
  const fallbackFleet = useMemo(() => generateFleet(28, 42), []);
  const [fleet, setFleet] = useState(fallbackFleet);
  const [filter, setFilter] = useState<"all" | RiskLevel>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    void loadFleetData(fallbackFleet).then((remoteFleet) => {
      if (active) {
        setFleet(remoteFleet);
      }
    });
    return () => {
      active = false;
    };
  }, [fallbackFleet]);

  const filtered = fleet.filter(a =>
    (filter === "all" || a.risk === filter) &&
    (query === "" || a.id.toLowerCase().includes(query.toLowerCase()) || a.model.toLowerCase().includes(query.toLowerCase()))
  );

  const riskDist = (["healthy", "watch", "warning", "critical"] as RiskLevel[]).map(r => ({
    name: r,
    value: fleet.filter(a => a.risk === r).length,
    color: { healthy: "var(--success)", watch: "var(--primary)", warning: "var(--warning)", critical: "var(--danger)" }[r],
  }));

  const fleetByModel = Array.from(new Set(fleet.map(a => a.model))).map(m => ({
    model: m.split(" ")[0],
    avgRul: Math.round(fleet.filter(a => a.model === m).reduce((s, a) => s + a.rul, 0) / fleet.filter(a => a.model === m).length),
    count: fleet.filter(a => a.model === m).length,
  }));

  const scatter = fleet.map(a => ({ x: a.cycles, y: a.rul, z: a.failureProb * 100, id: a.id, risk: a.risk }));

  const stats = {
    total: fleet.length,
    critical: fleet.filter(a => a.risk === "critical").length,
    avgHealth: Math.round(fleet.reduce((s, a) => s + a.health, 0) / fleet.length),
    avgRul: Math.round(fleet.reduce((s, a) => s + a.rul, 0) / fleet.length),
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] px-6 py-8">
        <div className="flex items-end justify-between flex-wrap gap-4 mb-6">
          <div>
            <div className="text-[11px] uppercase tracking-[0.25em] font-mono text-primary">Operations</div>
            <h1 className="text-3xl font-semibold tracking-tight mt-1">Fleet Overview</h1>
            <p className="text-sm text-muted-foreground mt-1">{fleet.length} engines · synced {new Date().toLocaleTimeString()}</p>
          </div>
          <div className="flex gap-2 items-center">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search ENG-..." className="pl-9 pr-3 py-2 rounded-md bg-surface border border-border text-sm w-56 focus:outline-none focus:border-primary" />
            </div>
            <div className="flex bg-surface border border-border rounded-md overflow-hidden">
              {(["all", "healthy", "watch", "warning", "critical"] as const).map(r => (
                <button key={r} onClick={() => setFilter(r)} className={`px-3 py-2 text-[11px] uppercase font-mono tracking-wider transition ${filter === r ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}>{r}</button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Stagger><Kpi label="Active Engines" value={stats.total} icon={<Plane className="w-4 h-4" />} delta="+2 since yesterday" /></Stagger>
          <Stagger delay={0.05}><Kpi label="Critical Risk" value={stats.critical} tone="danger" icon={<AlertTriangle className="w-4 h-4" />} delta="immediate action" /></Stagger>
          <Stagger delay={0.1}><Kpi label="Avg Health Index" value={stats.avgHealth} unit="/100" tone="success" icon={<Activity className="w-4 h-4" />} delta="+1.4 vs 30d" /></Stagger>
          <Stagger delay={0.15}><Kpi label="Avg RUL" value={stats.avgRul} unit="cycles" tone="primary" icon={<Wrench className="w-4 h-4" />} delta="across fleet" /></Stagger>
        </div>

        <div className="grid lg:grid-cols-3 gap-4 mb-6">
          <Stagger delay={0.1}>
            <Panel>
              <PanelHeader title="Risk Distribution" subtitle="Current fleet posture" />
              <div className="h-56">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={riskDist} dataKey="value" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                      {riskDist.map((e, i) => <Cell key={i} fill={e.color} stroke="transparent" />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {riskDist.map(r => (
                  <div key={r.name} className="flex items-center gap-2 text-xs">
                    <span className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                    <span className="capitalize text-muted-foreground">{r.name}</span>
                    <span className="ml-auto font-mono tabular-nums">{r.value}</span>
                  </div>
                ))}
              </div>
            </Panel>
          </Stagger>
          <Stagger delay={0.15}>
            <Panel>
              <PanelHeader title="RUL by Model" subtitle="Mean cycles remaining" />
              <div className="h-56">
                <ResponsiveContainer>
                  <BarChart data={fleetByModel}>
                    <CartesianGrid stroke="var(--grid)" vertical={false} />
                    <XAxis dataKey="model" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} cursor={{ fill: "var(--accent)" }} />
                    <Bar dataKey="avgRul" fill="var(--primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
          <Stagger delay={0.2}>
            <Panel>
              <PanelHeader title="Cycles vs RUL" subtitle="Bubble = failure prob" />
              <div className="h-56">
                <ResponsiveContainer>
                  <ScatterChart>
                    <CartesianGrid stroke="var(--grid)" />
                    <XAxis type="number" dataKey="x" name="cycles" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <YAxis type="number" dataKey="y" name="rul" tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} stroke="var(--border)" />
                    <ZAxis type="number" dataKey="z" range={[20, 200]} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 11 }} cursor={{ strokeDasharray: "3 3" }} />
                    <Scatter data={scatter} fill="var(--primary)" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </Stagger>
        </div>

        <Stagger delay={0.25}>
          <Panel className="p-0 overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">Engine Roster</div>
                <div className="text-xs text-muted-foreground">{filtered.length} of {fleet.length} engines</div>
              </div>
              <div className="text-[11px] font-mono text-muted-foreground flex items-center gap-2"><Filter className="w-3 h-3" /> sorted by RUL ascending</div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface/40 text-[10px] uppercase tracking-widest font-mono text-muted-foreground">
                  <tr>
                    <th className="text-left px-5 py-3">Engine</th>
                    <th className="text-left px-5 py-3">Model</th>
                    <th className="text-left px-5 py-3">Loc</th>
                    <th className="text-right px-5 py-3">Cycles</th>
                    <th className="text-right px-5 py-3">RUL</th>
                    <th className="text-right px-5 py-3">Health</th>
                    <th className="text-right px-5 py-3">Failure P</th>
                    <th className="text-left px-5 py-3">Risk</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a, i) => (
                    <motion.tr key={a.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.015 }} className="border-t border-border hover:bg-surface/40 transition group">
                      <td className="px-5 py-3 font-mono text-xs">{a.id}</td>
                      <td className="px-5 py-3 text-xs text-muted-foreground">{a.model}</td>
                      <td className="px-5 py-3 text-xs font-mono">{a.location}</td>
                      <td className="px-5 py-3 text-right tabular-nums font-mono text-xs">{a.cycles}</td>
                      <td className="px-5 py-3 text-right tabular-nums font-mono text-xs text-primary">{a.rul}</td>
                      <td className="px-5 py-3 text-right tabular-nums font-mono text-xs">
                        <div className="inline-flex items-center gap-2">
                          <div className="w-16 h-1 rounded-full bg-surface overflow-hidden">
                            <div className="h-full bg-gradient-signal" style={{ width: `${a.health}%` }} />
                          </div>
                          {a.health}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums font-mono text-xs">{(a.failureProb * 100).toFixed(1)}%</td>
                      <td className="px-5 py-3"><RiskBadge risk={a.risk} /></td>
                      <td className="px-5 py-3">
                        <Link to="/asset/$assetId" params={{ assetId: a.id }} className="text-xs text-primary opacity-0 group-hover:opacity-100 transition">View →</Link>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </Stagger>
      </div>
    </AppShell>
  );
}
