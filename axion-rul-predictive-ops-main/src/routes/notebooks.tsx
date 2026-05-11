import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Download, Database, GitBranch, Layers3, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Panel, PanelHeader, Stagger, Kpi } from "@/components/ui-blocks";

const NOTEBOOKS = [
  {
    title: "Notebook I - Data Preprocessing",
    href: "/notebooks/Notebook%20I%20Data%20Preprocessing.ipynb",
    summary:
      "Builds the Spark preprocessing pipeline that turns raw turbofan telemetry into model-ready tabular features.",
    methods: [
      "Spark session setup and RDD/DataFrame ingestion",
      "Missing-value cleanup and row filtering",
      "Low-variance feature removal",
      "Moving-average smoothing for noisy sensor traces",
      "Min-max normalization and standardization",
      "Principal Component Analysis for dimensionality reduction",
      "RUL labeling and sliding-window feature engineering",
    ],
    badge: "Preprocessing",
  },
  {
    title: "Notebook II - Predictive Analytics",
    href: "/notebooks/Notebook%20II%20Predictive%20Analytics.ipynb",
    summary:
      "Trains and evaluates regression and classification models over the preprocessed CMAPSS turbine dataset.",
    methods: [
      "LinearRegression and GeneralizedLinearRegression",
      "DecisionTreeRegressor",
      "LogisticRegression",
      "DecisionTreeClassifier",
      "RandomForestClassifier",
      "MultilayerPerceptronClassifier",
      "CrossValidator, ParamGridBuilder, and Spark evaluators",
    ],
    badge: "Modeling",
  },
];

export const Route = createFileRoute("/notebooks")({
  component: Notebooks,
  head: () => ({
    meta: [
      { title: "Research Notebooks · AXION/RUL" },
      {
        name: "description",
        content:
          "Integrated PySpark notebooks covering turbofan data preprocessing, feature engineering, and predictive analytics model training.",
      },
    ],
  }),
});

function Notebooks() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[1600px] px-6 py-8">
        <Stagger>
          <div className="mb-6">
            <div className="text-[11px] uppercase tracking-[0.25em] font-mono text-primary">Research</div>
            <h1 className="text-3xl font-semibold tracking-tight mt-1">Integrated Notebooks</h1>
            <p className="text-sm text-muted-foreground mt-1">
              The notebooks now ship with the app so the preprocessing and modeling workflow is accessible from the dashboard.
            </p>
          </div>
        </Stagger>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Stagger><Kpi label="Notebook Files" value={2} tone="primary" icon={<BookOpen className="w-4 h-4" />} /></Stagger>
          <Stagger delay={0.05}><Kpi label="Data Layer" value="Spark" tone="default" icon={<Database className="w-4 h-4" />} /></Stagger>
          <Stagger delay={0.1}><Kpi label="Model Families" value={6} tone="success" icon={<Layers3 className="w-4 h-4" />} /></Stagger>
          <Stagger delay={0.15}><Kpi label="Workflow" value="End-to-end" tone="warning" icon={<GitBranch className="w-4 h-4" />} /></Stagger>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          {NOTEBOOKS.map((notebook, index) => (
            <Stagger key={notebook.title} delay={index * 0.06}>
              <Panel glow className="h-full">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.25em] font-mono text-muted-foreground">{notebook.badge}</div>
                    <h2 className="mt-2 text-xl font-semibold tracking-tight">{notebook.title}</h2>
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{notebook.summary}</p>
                  </div>
                  <a
                    href={notebook.href}
                    download
                    className="inline-flex shrink-0 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-xs font-semibold uppercase tracking-wider text-foreground transition hover:border-primary/40 hover:bg-surface/80"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                </div>

                <div className="mb-4 rounded-md border border-border bg-background/40 p-3">
                  <div className="text-[10px] uppercase tracking-[0.2em] font-mono text-muted-foreground mb-2">Why it matters</div>
                  <p className="text-sm text-foreground/90 leading-relaxed">
                    {index === 0
                      ? "This notebook prepares the NASA C-MAPSS-style telemetry by cleaning, smoothing, normalizing, standardizing, and compressing the sensor space before labels are created for downstream training."
                      : "This notebook consumes the preprocessed parquet output and compares regression, binary classification, and multi-class classification approaches using Spark ML."}
                  </p>
                </div>

                <div>
                  <div className="text-[10px] uppercase tracking-[0.2em] font-mono text-muted-foreground mb-2">Core methods</div>
                  <div className="grid gap-2 md:grid-cols-2">
                    {notebook.methods.map((method) => (
                      <div key={method} className="flex items-start gap-2 rounded-md border border-border/70 bg-surface/40 px-3 py-2 text-xs text-muted-foreground">
                        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                        <span>{method}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Panel>
            </Stagger>
          ))}
        </div>

        <Stagger delay={0.2}>
          <Panel className="mt-6">
            <PanelHeader title="Training Data Used" subtitle="Shared dataset foundation across both notebooks" />
            <div className="grid lg:grid-cols-3 gap-4 text-sm">
              <div className="rounded-md border border-border bg-surface/30 p-4">
                <div className="text-[10px] uppercase tracking-[0.2em] font-mono text-muted-foreground">Dataset</div>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  NASA C-MAPSS turbofan engine degradation simulation data, consisting of multi-cycle engine telemetry, operating settings, and sensor channels.
                </p>
              </div>
              <div className="rounded-md border border-border bg-surface/30 p-4">
                <div className="text-[10px] uppercase tracking-[0.2em] font-mono text-muted-foreground">Prepared features</div>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  Cycle index, engine identifiers, operational settings, raw sensors, PCA components, normalized features, standardized features, and derived RUL labels.
                </p>
              </div>
              <div className="rounded-md border border-border bg-surface/30 p-4">
                <div className="text-[10px] uppercase tracking-[0.2em] font-mono text-muted-foreground">Outputs</div>
                <p className="mt-2 leading-relaxed text-muted-foreground">
                  Preprocessed parquet tables and fitted Spark ML models for RUL regression, failure zone classification, and maintenance decision support.
                </p>
              </div>
            </div>
          </Panel>
        </Stagger>
      </div>
    </AppShell>
  );
}
