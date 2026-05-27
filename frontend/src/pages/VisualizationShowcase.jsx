import plotComponentFactory from "react-plotly.js/factory";
import Plotly from "plotly.js/dist/plotly.min.js";
import {
  AlertTriangle,
  Boxes,
  Bug,
  Gauge,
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

const COMPLEXITY_SCORE_MIN = 1;
const COMPLEXITY_SCORE_MAX = 10;
/** Raw cyclomatic average at or above this value maps to score 10. */
const COMPLEXITY_RAW_CAP = 12;

function toComplexityScore(rawComplexity) {
  const scaled = (rawComplexity / COMPLEXITY_RAW_CAP) * COMPLEXITY_SCORE_MAX;
  const capped = Math.min(COMPLEXITY_SCORE_MAX, Math.max(COMPLEXITY_SCORE_MIN, scaled));
  return Math.round(capped * 10) / 10;
}

const projectSummary = {
  name: "Apache Commons Demo",
  loc: 48260,
  classes: 428,
  methods: 3140,
  commits: 1268,
  packages: 18,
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

const smellTypes = ["God Class", "Large Class", "Many Methods", "High Complexity"];
const smellMatrix = [
  [4, 8, 6, 7],
  [2, 5, 4, 4],
  [0, 2, 1, 1],
  [3, 4, 5, 3],
  [2, 6, 3, 5],
  [0, 1, 1, 2],
  [0, 1, 0, 1],
];

const GOD_CLASS_THRESHOLD = 0.65;

const silhouetteByClusters = [
  { k: 2, score: 0.41 },
  { k: 3, score: 0.52 },
  { k: 4, score: 0.58 },
  { k: 5, score: 0.54 },
  { k: 6, score: 0.49 },
  { k: 7, score: 0.46 },
];


const churnTrend = [
  { month: "Jan", core: 122, service: 88, persistence: 64 },
  { month: "Feb", core: 136, service: 92, persistence: 71 },
  { month: "Mar", core: 174, service: 118, persistence: 96 },
  { month: "Apr", core: 141, service: 104, persistence: 122 },
  { month: "May", core: 202, service: 136, persistence: 148 },
  { month: "Jun", core: 186, service: 142, persistence: 132 },
];



const packageTestSplit = [
  { name: "core.parser", production: 9280, test: 1840 },
  { name: "core.model", production: 7520, test: 1320 },
  { name: "api", production: 5580, test: 640 },
  { name: "persistence", production: 4810, test: 810 },
  { name: "service", production: 6120, test: 1130 },
  { name: "utils", production: 3720, test: 360 },
  { name: "test.support", production: 1240, test: 3890 },
];
const topPackageTestSplit = [...packageTestSplit]
  .sort((a, b) => (b.production + b.test) - (a.production + a.test))
  .slice(0, 12);

const packageCoupling = [
  { name: "core.parser", afferent: 14, efferent: 22 },
  { name: "core.model", afferent: 18, efferent: 16 },
  { name: "api", afferent: 6, efferent: 9 },
  { name: "persistence", afferent: 11, efferent: 14 },
  { name: "service", afferent: 9, efferent: 17 },
  { name: "utils", afferent: 22, efferent: 4 },
  { name: "test.support", afferent: 3, efferent: 8 },
];

const packageMaintainability = packages.map((item) => ({
  name: item.name,
  maintainability: Math.round(100 - item.complexity * 4.2 - item.risk * 18),
}));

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
  const packageLoc = packages.map((item) => item.loc);
  const totalPackageLoc = packageLoc.reduce((sum, loc) => sum + loc, 0);
  const packageNames = packages.map((item) => item.name);
  const avgLocPerClass = packages.map((item) => Math.round(item.loc / item.classes));
  const rawAvgComplexity = packages.reduce((sum, item) => sum + item.complexity, 0) / packages.length;
  const avgComplexityScore = toComplexityScore(rawAvgComplexity);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard icon={Ruler} label="Lines of code" value={projectSummary.loc.toLocaleString()} detail="Total size of Java code analysed" />
        <StatCard icon={Boxes} label="Classes" value={projectSummary.classes} detail="Main unit used to calculate smells and risk" tone="indigo" />
        <StatCard icon={Layers3} label="Packages" value={projectSummary.packages} detail="Modular structure of the project" />
        <StatCard icon={GitCommitHorizontal} label="Commits" value={projectSummary.commits} detail="Base for churn and bug-proneness" tone="amber" />
        <StatCard
          icon={Gauge}
          label="Avg complexity"
          value={`${avgComplexityScore} / 10`}
          detail={`1 = simple, 10 = complex.`}
          tone="rose"
        />
      </div>

      <div className="grid gap-5">
        <ChartPanel title="Project structure treemap">
          <div className="h-96">
            <Plot
              data={[
                {
                  type: "treemap",
                  branchvalues: "total",
                  labels: ["Project", ...packageNames],
                  parents: ["", ...packages.map(() => "Project")],
                  values: [totalPackageLoc, ...packageLoc],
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

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartPanel title="Production vs test code by package">
          <div className="h-80">
            <Plot
              data={[
                {
                  type: "bar",
                  name: "Production",
                  x: topPackageTestSplit.map((item) => item.name),
                  y: topPackageTestSplit.map((item) => item.production),
                  marker: { color: "#0891b2" },
                  hovertemplate: "%{x}<br>Production: %{y:,} LOC<extra></extra>",
                },
                {
                  type: "bar",
                  name: "Test",
                  x: topPackageTestSplit.map((item) => item.name),
                  y: topPackageTestSplit.map((item) => item.test),
                  marker: { color: "#7c3aed" },
                  hovertemplate: "%{x}<br>Test: %{y:,} LOC<extra></extra>",
                },
              ]}
              layout={{
                ...compactLayout,
                barmode: "group",
                legend: { orientation: "h", x: 0, y: 1.14 },
                xaxis: { showticklabels: false, ticks: "", automargin: true },
                yaxis: { title: "Lines of code", gridcolor: "#e2e8f0" },
                margin: { t: 8, r: 20, b: 38, l: 58 },
              }}
              config={chartConfig}
              className="h-full w-full"
              useResizeHandler
            />
          </div>
          <ChartNote>
            Top 12 packages by combined production and test LOC are shown. Thin test layers in core packages
            often correlate with regression risk during refactors.
          </ChartNote>
        </ChartPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartPanel title="Average class size by package">
          <div className="h-80">
            <Plot
              data={[
                {
                  type: "bar",
                  x: packageNames,
                  y: avgLocPerClass,
                  marker: {
                    color: avgLocPerClass,
                    colorscale: [
                      [0, "#d1fae5"],
                      [0.5, "#fbbf24"],
                      [1, "#dc2626"],
                    ],
                  },
                  hovertemplate: "%{x}<br>Avg LOC/class: %{y}<extra></extra>",
                },
              ]}
              layout={{
                ...compactLayout,
                xaxis: { tickangle: -28, automargin: true },
                yaxis: { title: "Avg LOC per class", gridcolor: "#e2e8f0" },
                margin: { t: 8, r: 20, b: 88, l: 58 },
              }}
              config={chartConfig}
              className="h-full w-full"
              useResizeHandler
            />
          </div>
          <ChartNote>High averages indicate packages that may hide god classes or weak decomposition.</ChartNote>
        </ChartPanel>

        <ChartPanel title="Package coupling (afferent vs efferent)">
          <div className="h-80">
            <Plot
              data={[
                {
                  type: "bar",
                  name: "Afferent (used by others)",
                  x: packageCoupling.map((item) => item.name),
                  y: packageCoupling.map((item) => item.afferent),
                  marker: { color: "#0e7490" },
                  hovertemplate: "%{x}<br>Incoming dependencies: %{y}<extra></extra>",
                },
                {
                  type: "bar",
                  name: "Efferent (depends on others)",
                  x: packageCoupling.map((item) => item.name),
                  y: packageCoupling.map((item) => item.efferent),
                  marker: { color: "#ea580c" },
                  hovertemplate: "%{x}<br>Outgoing dependencies: %{y}<extra></extra>",
                },
              ]}
              layout={{
                ...compactLayout,
                barmode: "group",
                legend: { orientation: "h", x: 0, y: 1.14 },
                xaxis: { tickangle: -28, automargin: true },
                yaxis: { title: "Dependency count", gridcolor: "#e2e8f0" },
                margin: { t: 8, r: 20, b: 88, l: 58 },
              }}
              config={chartConfig}
              className="h-full w-full"
              useResizeHandler
            />
          </div>
          <ChartNote>
            Packages with high efferent coupling are fragile change points; high afferent packages are shared foundations.
          </ChartNote>
        </ChartPanel>
      </div>

      <ChartPanel title="Estimated maintainability by package">
        <div className="h-72">
          <Plot
            data={[
              {
                type: "bar",
                x: packageMaintainability.map((item) => item.name),
                y: packageMaintainability.map((item) => item.maintainability),
                marker: {
                  color: packageMaintainability.map((item) => item.maintainability),
                  colorscale: [
                    [0, "#9f1239"],
                    [0.5, "#fbbf24"],
                    [1, "#059669"],
                  ],
                  cmin: 40,
                  cmax: 90,
                },
                hovertemplate: "%{x}<br>Maintainability index: %{y}<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              shapes: [
                {
                  type: "line",
                  xref: "paper",
                  x0: 0,
                  x1: 1,
                  y0: 65,
                  y1: 65,
                  line: { color: "#94a3b8", width: 1, dash: "dash" },
                },
              ],
              annotations: [
                {
                  xref: "paper",
                  x: 1,
                  y: 65,
                  xanchor: "right",
                  yanchor: "bottom",
                  text: "Target threshold",
                  showarrow: false,
                  font: { size: 11, color: "#64748b" },
                },
              ],
              xaxis: { tickangle: -28, automargin: true },
              yaxis: { title: "Maintainability index", range: [35, 95], gridcolor: "#e2e8f0" },
              margin: { t: 8, r: 20, b: 88, l: 58 },
            }}
            config={chartConfig}
            className="h-full w-full"
            useResizeHandler
          />
        </div>
        <ChartNote>
          Derived from complexity and risk signals. Packages below the dashed line are good refactor candidates.
        </ChartNote>
      </ChartPanel>
    </div>
  );
}

function GodClassesSection() {
  const ranked = [...classes].sort((a, b) => b.godScore - a.godScore);
  const godClassCount = packages.reduce((sum, item) => sum + item.godClasses, 0);
  const heatmapRows = smellMatrix
    .map((row, index) => ({
      name: packages[index]?.name ?? "n/a",
      values: row,
      total: row.reduce((sum, value) => sum + value, 0),
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 12);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <StatCard icon={ShieldAlert} label="God classes detected" value={godClassCount} detail="Classes above the ML risk threshold" tone="rose" />
        <StatCard icon={Boxes} label="Worst package" value="core.parser" detail="Highest god-class concentration" tone="indigo" />
      </div>

      <ChartPanel title="Package × smell heatmap">
          <div className="h-80">
            <Plot
              data={[
                {
                  type: "heatmap",
                  x: smellTypes,
                  y: heatmapRows.map((item) => item.name),
                  z: heatmapRows.map((item) => item.values),
                  colorscale: [
                    [0, "#ede9fe"],
                    [0.45, "#8b5cf6"],
                    [1, "#312e81"],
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
                yaxis: { autorange: "reversed", automargin: true },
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
                shapes: [
                  {
                    type: "line",
                    xref: "x",
                    x0: GOD_CLASS_THRESHOLD,
                    x1: GOD_CLASS_THRESHOLD,
                    yref: "paper",
                    y0: 0,
                    y1: 1,
                    line: { color: "#1d3ae1", width: 1, dash: "dash" },
                  },
                ],
              }}
              config={chartConfig}
              className="h-full w-full"
              useResizeHandler
            />
          </div>
          <ChartNote>
            Bar length and color represent the god-class score. The dashed line marks the detection threshold ({GOD_CLASS_THRESHOLD}).
          </ChartNote>
        </ChartPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
       <ChartPanel title="God classes detected per package">
        <div className="h-80">
          {(() => {
            // Create a sorted copy of packages based on godClasses (descending)
            const sorted = [...packages].sort((a, b) => b.godClasses - a.godClasses);
            
            return (
              <Plot
                data={[
                  {
                    type: "bar",
                    orientation: "h",
                    // Use the sorted data
                    y: sorted.map((item) => item.name),
                    x: sorted.map((item) => item.godClasses),
                    marker: {
                      color: ["#4f46e5", "#7c3aed", "#0891b2", "#d97706", "#db2777", "#059669", "#475569"],
                    },
                    hovertemplate: "%{y}<br>God classes: %{x}<extra></extra>",
                  },
                ]}
                layout={{
                  ...compactLayout,
                  xaxis: { title: "Detected god classes", dtick: 1, gridcolor: "#e2e8f0" },
                  // 'reversed' combined with the sorted array puts the highest value at the top
                  yaxis: { automargin: true, autorange: "reversed" },
                  margin: { t: 8, r: 20, b: 48, l: 120 },
                }}
                config={chartConfig}
                className="h-full w-full"
                useResizeHandler
              />
            );
          })()}
        </div>
        <ChartNote>ML-detected god classes grouped by package. Longer bars highlight packages to refactor first.</ChartNote>
      </ChartPanel>

      </div>

      <ChartPanel title="Silhouette score by cluster count">
        <div className="h-80">
          <Plot
            data={[
              {
                type: "bar",
                x: silhouetteByClusters.map((item) => `k=${item.k}`),
                y: silhouetteByClusters.map((item) => item.score),
                marker: {
                  color: silhouetteByClusters.map((item) => item.score),
                  colorscale: [
                    [0, "#fef3c7"],
                    [0.5, "#f59e0b"],
                    [1, "#b45309"],
                  ],
                  cmin: 0.4,
                  cmax: 0.6,
                },
                hovertemplate: "%{x}<br>Silhouette: %{y:.2f}<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              xaxis: { title: "Number of clusters", gridcolor: "#e2e8f0" },
              yaxis: { title: "Silhouette score", range: [0.35, 0.65], gridcolor: "#e2e8f0" },
              margin: { t: 8, r: 20, b: 52, l: 58 },
            }}
            config={chartConfig}
            className="h-full w-full"
            useResizeHandler
          />
        </div>
        <ChartNote>Peak silhouette suggests the best k for clustering method groups before god-class labelling.</ChartNote>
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
        <StatCard icon={Bug} label="High-risk classes" value="4" detail="Bug probability above 65%" tone="rose" />
        <StatCard icon={GitCommitHorizontal} label="Highest churn" value="184" detail="Edits focused on RepositoryAnalyzer" tone="amber" />
        <StatCard icon={AlertTriangle} label="Avg bug probability" value="54%" detail="Analysed class average" tone="indigo" />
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
          </p>
        </header>

        <section className="mt-8">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Section 1</p>
            <h2 className="text-2xl font-semibold text-slate-950">Base metrics</h2>
          </div>
          <BaseMetricsSection />
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Section 2</p>
            <h2 className="text-2xl font-semibold text-slate-950">God classes analysis</h2>
          </div>
          <GodClassesSection />
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Section 3</p>
            <h2 className="text-2xl font-semibold text-slate-950">Bug detection analysis</h2>
          </div>
          <BugDetectionSection />
        </section>
      </div>
    </main>
  );
}

export default VisualizationShowcase;
