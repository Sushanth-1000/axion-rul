import { Link, useLocation } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Plane,
  Upload,
  Brain,
  AlertTriangle,
  FlaskConical,
  Activity,
  BookOpen,
  Zap,
} from "lucide-react";
import { ReactNode } from "react";

const NAV = [
  { to: "/fleet", label: "Fleet", icon: LayoutDashboard },
  { to: "/asset/ENG-1000", label: "Asset", icon: Plane },
  { to: "/ingest", label: "Ingest", icon: Upload },
  { to: "/insights", label: "Insights", icon: Brain },
  { to: "/notebooks", label: "Notebooks", icon: BookOpen },
  { to: "/alerts", label: "Alerts", icon: AlertTriangle },
  { to: "/simulate", label: "Simulate", icon: FlaskConical },
  { to: "/monitoring", label: "Monitoring", icon: Activity },
];

export function AppShell({ children }: { children: ReactNode }) {
  const loc = useLocation();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border">
        <div className="mx-auto max-w-[1600px] px-6 h-16 flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative w-8 h-8 rounded-md bg-gradient-signal grid place-items-center shadow-glow">
              <Zap className="w-4 h-4 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight">AXION<span className="text-primary">/</span>RUL</div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-mono">Predictive Ops</div>
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-1 ml-4">
            {NAV.map((n) => {
              const active = loc.pathname.startsWith(n.to.split("/").slice(0, 2).join("/")) && n.to !== "/";
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={`relative px-3 py-2 rounded-md text-xs font-medium uppercase tracking-wider transition-colors flex items-center gap-2 ${
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <n.icon className="w-3.5 h-3.5" />
                  {n.label}
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-2 -bottom-0.5 h-0.5 bg-gradient-signal rounded-full"
                    />
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface border border-border">
              <span className="w-1.5 h-1.5 rounded-full bg-success live-dot" />
              <span className="text-[11px] font-mono text-muted-foreground">FEED LIVE</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-metal border border-border grid place-items-center text-[11px] font-mono">RR</div>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto max-w-[1600px] px-6 py-6 flex flex-wrap gap-4 items-center justify-between text-xs text-muted-foreground font-mono">
          <div>© AXION/RUL — Predictive Maintenance Platform · v2.4.1</div>
          <div className="flex gap-4">
            <span>NASA C-MAPSS compatible</span>
            <span>·</span>
            <span>ISO 27001</span>
            <span>·</span>
            <span>SOC 2 Type II</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
