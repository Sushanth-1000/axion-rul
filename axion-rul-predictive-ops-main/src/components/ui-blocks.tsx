import { motion } from "framer-motion";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({ children, className, glow }: { children: ReactNode; className?: string; glow?: boolean }) {
  return (
    <div className={cn("panel p-5 relative overflow-hidden", glow && "glow-ring", className)}>
      {children}
    </div>
  );
}

export function PanelHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-4 gap-4">
      <div>
        <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stagger({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Kpi({
  label,
  value,
  unit,
  delta,
  tone = "default",
  icon,
}: {
  label: string;
  value: string | number;
  unit?: string;
  delta?: string;
  tone?: "default" | "success" | "warning" | "danger" | "primary";
  icon?: ReactNode;
}) {
  const toneClass = {
    default: "text-foreground",
    success: "text-success",
    warning: "text-warning",
    danger: "text-danger",
    primary: "text-primary",
  }[tone];
  return (
    <Panel className="group">
      <div className="flex items-start justify-between">
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground font-mono">{label}</div>
        {icon && <div className="text-muted-foreground/60 group-hover:text-primary transition-colors">{icon}</div>}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <div className={cn("text-3xl font-semibold tracking-tight tabular-nums", toneClass)}>{value}</div>
        {unit && <div className="text-xs text-muted-foreground font-mono">{unit}</div>}
      </div>
      {delta && <div className="mt-1 text-[11px] text-muted-foreground font-mono">{delta}</div>}
    </Panel>
  );
}

export function RiskBadge({ risk }: { risk: "healthy" | "watch" | "warning" | "critical" }) {
  const styles = {
    healthy: "bg-success/15 text-success border-success/30",
    watch: "bg-primary/15 text-primary border-primary/30",
    warning: "bg-warning/15 text-warning border-warning/30",
    critical: "bg-danger/15 text-danger border-danger/30",
  }[risk];
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] uppercase tracking-wider font-mono", styles)}>
      <span className={cn("w-1.5 h-1.5 rounded-full", {
        "bg-success": risk === "healthy",
        "bg-primary pulse-dot": risk === "watch",
        "bg-warning pulse-dot": risk === "warning",
        "bg-danger pulse-dot": risk === "critical",
      })} />
      {risk}
    </span>
  );
}
