import plotComponentFactory from "react-plotly.js/factory";
import Plotly from "plotly.js/dist/plotly.min.js";
import {
  Activity,
  AlertTriangle,
  Boxes,
  Bug,
  GitCommitHorizontal,
  Layers3,
  Ruler,
  ShieldAlert,
} from "lucide-react";

const createPlotlyComponent = plotComponentFactory.default ?? plotComponentFactory;
const Plot = createPlotlyComponent(Plotly);

const chartConfig = {
  displayModeBar: false,
  responsive: true,
};

const compactLayout = {
  autosize: true,
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "rgba(0,0,0,0)",
  font: { color: "#334155", family: "Inter, system-ui, sans-serif" },
  margin: { t: 28, r: 20, b: 52, l: 58 },
};

const projectSummary = {
  name: "Apache Commons Demo",
  loc: 48260,
  classes: 428,
  methods: 3140,
  commits: 1268,
  packages: 18,
  avgComplexity: 8.7,
};

const packages = [
  { name: "core.parser", loc: 11120, classes: 76, complexity: 12.4, risk: 0.74, godClasses: 4 },
  { name: "core.model", loc: 8840, classes: 68, complexity: 9.6, risk: 0.61, godClasses: 2 },
  { name: "api", loc: 6220, classes: 52, complexity: 6.8, risk: 0.36, godClasses: 0 },
  { name: "persistence", loc: 5620, classes: 49, complexity: 11.3, risk: 0.69, godClasses: 3 },
  { name: "service", loc: 7250, classes: 63, complexity: 10.8, risk: 0.67, godClasses: 2 },
  { name: "utils", loc: 4080, classes: 58, complexity: 5.1, risk: 0.28, godClasses: 0 },
  { name: "test.support", loc: 5130, classes: 62, complexity: 4.9, risk: 0.22, godClasses: 0 },
];

const classes = [
  {
    name: "RepositoryAnalyzer",
    package: "core.parser",
    loc: 920,
    methods: 64,
    fields: 21,
    complexity: 31,
    cohesion: 0.22,
    godScore: 0.94,
    bugProbability: 0.82,
    churn: 184,
  },
  {
    name: "DependencyGraphBuilder",
    package: "core.model",
    loc: 760,
    methods: 48,
    fields: 16,
    complexity: 24,
    cohesion: 0.31,
    godScore: 0.81,
    bugProbability: 0.66,
    churn: 121,
  },
  {
    name: "PersistenceGateway",
    package: "persistence",
    loc: 690,
    methods: 43,
    fields: 14,
    complexity: 27,
    cohesion: 0.28,
    godScore: 0.78,
    bugProbability: 0.77,
    churn: 156,
  },
  {
    name: "AnalysisCoordinator",
    package: "service",
    loc: 640,
    methods: 39,
    fields: 12,
    complexity: 22,
    cohesion: 0.35,
    godScore: 0.69,
    bugProbability: 0.71,
    churn: 137,
  },
  {
    name: "MetricNormalizer",
    package: "utils",
    loc: 240,
    methods: 18,
    fields: 4,
    complexity: 8,
    cohesion: 0.74,
    godScore: 0.21,
    bugProbability: 0.24,
    churn: 38,
  },
  {
    name: "ApiController",
    package: "api",
    loc: 350,
    methods: 21,
    fields: 6,
    complexity: 12,
    cohesion: 0.62,
    godScore: 0.31,
    bugProbability: 0.39,
    churn: 74,
  },
  {
    name: "ResultSerializer",
    package: "core.parser",
    loc: 430,
    methods: 25,
    fields: 7,
    complexity: 16,
    cohesion: 0.51,
    godScore: 0.46,
    bugProbability: 0.58,
    churn: 94,
  },
  {
    name: "FixtureFactory",
    package: "test.support",
    loc: 310,
    methods: 32,
    fields: 9,
    complexity: 7,
    cohesion: 0.79,
    godScore: 0.33,
    bugProbability: 0.18,
    churn: 46,
  },
];

const smellTypes = ["God Class", "Large Class", "Low Cohesion", "Many Methods", "High Coupling"];
const smellMatrix = [
  [4, 8, 6, 7, 5],
  [2, 5, 4, 4, 3],
  [0, 2, 1, 1, 2],
  [3, 4, 5, 3, 4],
  [2, 6, 3, 5, 3],
  [0, 1, 1, 2, 1],
  [0, 1, 0, 1, 0],
];

const churnTrend = [
  { month: "Jan", core: 122, service: 88, persistence: 64 },
  { month: "Feb", core: 136, service: 92, persistence: 71 },
  { month: "Mar", core: 174, service: 118, persistence: 96 },
  { month: "Apr", core: 141, service: 104, persistence: 122 },
  { month: "May", core: 202, service: 136, persistence: 148 },
  { month: "Jun", core: 186, service: 142, persistence: 132 },
];

function StatCard({ icon: Icon, label, value, detail, tone = "cyan" }) {
  const tones = {
    cyan: "bg-cyan-50 text-cyan-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    indigo: "bg-indigo-50 text-indigo-700",
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
        </div>
        <span className={`rounded-md p-2 ${tones[tone]}`}>
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-sm text-slate-500">{detail}</p>
    </div>
  );
}

function ChartPanel({ title, children, className = "" }) {
  return (
    <section className={`rounded-lg border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function ChartNote({ children }) {
  return <p className="mt-3 text-sm text-slate-500">{children}</p>;
}

function RiskBadge({ value }) {
  const level = value >= 0.75 ? "High" : value >= 0.5 ? "Medium" : "Low";
  const className =
    value >= 0.75
      ? "bg-rose-100 text-rose-700"
      : value >= 0.5
        ? "bg-amber-100 text-amber-800"
        : "bg-emerald-100 text-emerald-700";

  return <span className={`rounded px-2 py-1 text-xs font-semibold ${className}`}>{level}</span>;
}

function BaseMetricsSection() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Ruler} label="Lines of code" value={projectSummary.loc.toLocaleString()} detail="Dimensione totale del codice Java analizzato" />
        <StatCard icon={Boxes} label="Classes" value={projectSummary.classes} detail="Unita principali su cui calcolare smell e rischio" tone="indigo" />
        <StatCard icon={Layers3} label="Packages" value={projectSummary.packages} detail="Struttura modulare del progetto" />
        <StatCard icon={GitCommitHorizontal} label="Commits" value={projectSummary.commits} detail="Base storica per churn e bug-proneness" tone="amber" />
      </div>

      <div className="grid gap-5">
        <ChartPanel title="Project structure treemap">
          <div className="h-96">
            <Plot
              data={[
                {
                  type: "treemap",
                  labels: ["Project", ...packages.map((item) => item.name)],
                  parents: ["", ...packages.map(() => "Project")],
                  values: [projectSummary.loc, ...packages.map((item) => item.loc)],
                  textinfo: "label+value",
                  marker: {
                    colors: [0, ...packages.map((item) => item.complexity)],
                    colorscale: [
                      [0, "#ecfeff"],
                      [0.5, "#67e8f9"],
                      [1, "#155e75"],
                    ],
                    colorbar: {
                      title: {
                        text: "Avg class<br>complexity",
                      },
                    },
                  },
                  hovertemplate:
                    "%{label}<br>LOC: %{value}<br>Avg class complexity: %{color:.1f}<extra></extra>",
                },
              ]}
              layout={{ ...compactLayout, margin: { t: 8, r: 8, b: 8, l: 8 } }}
              config={chartConfig}
              className="h-full w-full"
              useResizeHandler
            />
          </div>
          <ChartNote>
            Rectangle size represents LOC. Color represents average class complexity in that package.
          </ChartNote>
        </ChartPanel>
      </div>
    </div>
  );
}

function GodClassesSection() {
  const ranked = [...classes].sort((a, b) => b.godScore - a.godScore);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard icon={ShieldAlert} label="God classes detected" value="4" detail="Classi sopra la soglia di rischio architetturale" tone="rose" />
        <StatCard icon={Activity} label="Worst cohesion" value="0.22" detail="Valore basso: responsabilita troppo disperse" tone="amber" />
        <StatCard icon={Boxes} label="Worst package" value="core.parser" detail="Concentrazione maggiore di smell" tone="indigo" />
      </div>

      <div className="grid gap-5">
        <ChartPanel title="God class score ranking">
          <div className="h-96">
            <Plot
              data={[
                {
                  type: "bar",
                  orientation: "h",
                  x: ranked.map((item) => item.godScore),
                  y: ranked.map((item) => item.name),
                  marker: { color: ranked.map((item) => item.godScore), colorscale: "Reds" },
                  hovertemplate:
                    "%{y}<br>Score: %{x:.2f}<br>Package: %{customdata[0]}<br>LOC: %{customdata[1]}<extra></extra>",
                  customdata: ranked.map((item) => [item.package, item.loc]),
                },
              ]}
              layout={{
                ...compactLayout,
                xaxis: { title: "God class score", range: [0, 1], gridcolor: "#e2e8f0" },
                yaxis: { automargin: true, autorange: "reversed" },
              }}
              config={chartConfig}
              className="h-full w-full"
              useResizeHandler
            />
          </div>
          <ChartNote>
            Bar length and color represent the God Class score. Higher values mean stronger God Class signals.
          </ChartNote>
        </ChartPanel>
      </div>

      <ChartPanel title="Package x smell heatmap">
        <div className="h-80">
          <Plot
            data={[
              {
                type: "heatmap",
                x: smellTypes,
                y: packages.map((item) => item.name),
                z: smellMatrix,
                colorscale: [
                  [0, "#f8fafc"],
                  [0.5, "#fb923c"],
                  [1, "#9f1239"],
                ],
                colorbar: {
                  title: {
                    text: "Detected<br>smells",
                  },
                },
                hovertemplate: "%{y}<br>%{x}: %{z}<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              xaxis: { automargin: true },
              yaxis: { automargin: true },
            }}
            config={chartConfig}
            className="h-full w-full"
            useResizeHandler
          />
        </div>
        <ChartNote>
          Each cell shows how many times a smell type was detected in a package. Darker color means more detections.
        </ChartNote>
      </ChartPanel>
    </div>
  );
}

function BugDetectionSection() {
  const riskyClasses = [...classes].sort((a, b) => b.bugProbability - a.bugProbability);
  const riskBuckets = [
    {
      label: "Low",
      range: "0-35%",
      color: "#10b981",
      count: classes.filter((item) => item.bugProbability < 0.35).length,
    },
    {
      label: "Medium",
      range: "35-65%",
      color: "#f59e0b",
      count: classes.filter((item) => item.bugProbability >= 0.35 && item.bugProbability < 0.65).length,
    },
    {
      label: "High",
      range: "65-80%",
      color: "#f97316",
      count: classes.filter((item) => item.bugProbability >= 0.65 && item.bugProbability < 0.8).length,
    },
    {
      label: "Critical",
      range: "80-100%",
      color: "#e11d48",
      count: classes.filter((item) => item.bugProbability >= 0.8).length,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard icon={Bug} label="High-risk classes" value="4" detail="Probabilita bug sopra il 65%" tone="rose" />
        <StatCard icon={GitCommitHorizontal} label="Highest churn" value="184" detail="Modifiche concentrate su RepositoryAnalyzer" tone="amber" />
        <StatCard icon={AlertTriangle} label="Avg bug probability" value="54%" detail="Media sulle classi campionate" tone="indigo" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <ChartPanel title="Churn vs complexity risk map">
          <div className="h-96">
            <Plot
              data={[
                {
                  type: "scatter",
                  mode: "markers",
                  x: classes.map((item) => item.churn),
                  y: classes.map((item) => item.complexity),
                  text: classes.map((item) => item.name),
                  marker: {
                    size: classes.map((item) => Math.max(16, item.loc / 24)),
                    color: classes.map((item) => item.bugProbability),
                    colorscale: "YlOrRd",
                    colorbar: {
                      title: {
                        text: "Bug<br>probability",
                      },
                      tickformat: ".0%",
                    },
                    opacity: 0.84,
                    line: { color: "#ffffff", width: 1 },
                  },
                  hovertemplate:
                    "%{text}<br>Churn: %{x}<br>Complexity: %{y}<br>Bug probability: %{customdata:.0%}<extra></extra>",
                  customdata: classes.map((item) => item.bugProbability),
                },
              ]}
              layout={{
                ...compactLayout,
                xaxis: { title: "Code churn", gridcolor: "#e2e8f0" },
                yaxis: { title: "Complexity", gridcolor: "#e2e8f0" },
              }}
              config={chartConfig}
              className="h-full w-full"
              useResizeHandler
            />
          </div>
          <ChartNote>
            X is code churn, Y is complexity, bubble size is LOC, and color is predicted bug probability.
          </ChartNote>
        </ChartPanel>

        <ChartPanel title="Project bug risk overview">
          <div className="h-96">
            <Plot
              data={[
                {
                  type: "pie",
                  hole: 0.58,
                  labels: riskBuckets.map((item) => `${item.label} risk`),
                  values: riskBuckets.map((item) => item.count),
                  marker: {
                    colors: riskBuckets.map((item) => item.color),
                    line: { color: "#ffffff", width: 3 },
                  },
                  textinfo: "label+percent",
                  textposition: "outside",
                  hovertemplate:
                    "%{label}<br>Classes: %{value}<br>Probability range: %{customdata}<extra></extra>",
                  customdata: riskBuckets.map((item) => item.range),
                  sort: false,
                },
              ]}
              layout={{
                ...compactLayout,
                showlegend: true,
                legend: { orientation: "h", x: 0, y: -0.08 },
                margin: { t: 18, r: 24, b: 64, l: 24 },
                annotations: [
                  {
                    text: "Risk<br>mix",
                    showarrow: false,
                    font: { size: 18, color: "#0f172a" },
                  },
                ],
              }}
              config={chartConfig}
              className="h-full w-full"
              useResizeHandler
            />
          </div>
          <ChartNote>
            Groups classes by predicted bug probability to give a quick overall quality check.
          </ChartNote>
        </ChartPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <ChartPanel title="Churn trend by package">
          <div className="h-80">
            <Plot
              data={[
                {
                  type: "scatter",
                  mode: "lines+markers",
                  name: "core",
                  x: churnTrend.map((item) => item.month),
                  y: churnTrend.map((item) => item.core),
                  line: { color: "#0891b2", width: 3 },
                },
                {
                  type: "scatter",
                  mode: "lines+markers",
                  name: "service",
                  x: churnTrend.map((item) => item.month),
                  y: churnTrend.map((item) => item.service),
                  line: { color: "#7c3aed", width: 3 },
                },
                {
                  type: "scatter",
                  mode: "lines+markers",
                  name: "persistence",
                  x: churnTrend.map((item) => item.month),
                  y: churnTrend.map((item) => item.persistence),
                  line: { color: "#ea580c", width: 3 },
                },
              ]}
              layout={{
                ...compactLayout,
                legend: { orientation: "h", x: 0, y: 1.16 },
                xaxis: { title: "Month", gridcolor: "#e2e8f0" },
                yaxis: { title: "Changed lines", gridcolor: "#e2e8f0" },
              }}
              config={chartConfig}
              className="h-full w-full"
              useResizeHandler
            />
          </div>
          <ChartNote>
            Each line shows changed lines over time for one package.
          </ChartNote>
        </ChartPanel>

        <ChartPanel title="Top risky classes">
          <div className="overflow-hidden rounded-md border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Bug probability</th>
                  <th className="px-4 py-3">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {riskyClasses.slice(0, 6).map((item) => (
                  <tr key={item.name}>
                    <td className="px-4 py-3 font-medium text-slate-950">{item.name}</td>
                    <td className="px-4 py-3 text-slate-600">{item.package}</td>
                    <td className="px-4 py-3 text-slate-600">{Math.round(item.bugProbability * 100)}%</td>
                    <td className="px-4 py-3">
                      <RiskBadge value={item.bugProbability} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartPanel>
      </div>
    </div>
  );
}

function VisualizationShowcase() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="border-b border-slate-200 pb-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-700">Javalytics prototype</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950 sm:text-5xl">
            Visual analytics dashboard
          </h1>
          <p className="mt-3 max-w-3xl text-slate-600">
            Mockup con le visualizzazioni piu utili per metriche base, god classes e bug detection.
          </p>
        </header>

        <section className="mt-8">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Section 1</p>
            <h2 className="text-2xl font-semibold text-slate-950">Metriche base</h2>
          </div>
          <BaseMetricsSection />
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Section 2</p>
            <h2 className="text-2xl font-semibold text-slate-950">Analisi god classes</h2>
          </div>
          <GodClassesSection />
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Section 3</p>
            <h2 className="text-2xl font-semibold text-slate-950">Analisi bug detection</h2>
          </div>
          <BugDetectionSection />
        </section>
      </div>
    </main>
  );
}

export default VisualizationShowcase;
