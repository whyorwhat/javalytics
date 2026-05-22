import { Activity, Boxes, ShieldAlert } from "lucide-react";
import {
  ChartNote,
  ChartPanel,
  EmptyPanel,
  Plot,
  StatCard,
  GOD_CLASS_THRESHOLD,
  chartConfig,
  classComplexity,
  classPackage,
  compactLayout,
  formatNumber,
  godScore,
  number,
  openCodeFromPlot,
  packageClassMap,
  silhouetteByClusters,
  smellMatrix,
  smellTypes
} from "./analysisShared.jsx";
import ChangeImpactRankingChart from "../../components/project-analysis/ChangeImpactRankingChart.jsx";

export default function GodClassTab({ analysis, onOpenCode }) {
  const classes = analysis.classes;
  const packages = analysis.packages;
  const classMap = packageClassMap(classes);
  const maxValues = {
    loc: Math.max(...classes.map((item) => number(item.loc)), 1),
    methods: Math.max(...classes.map((item) => number(item.methods)), 1),
    complexity: Math.max(...classes.map((item) => classComplexity(item)), 1),
    coupling: Math.max(...classes.map((item) => number(item.coupling)), 1),
  };
  const ranked = [...classes]
    .map((item) => ({ ...item, god_score: godScore(item, maxValues) }))
    .sort((a, b) => b.god_score - a.god_score);
  const godClasses = ranked.filter((item) => item.is_god_class);
  const packageCounts = packages
    .map((item) => ({
      name: item.name,
      count: classes.filter((classItem) => classPackage(classItem) === item.name && classItem.is_god_class).length,
    }))
    .sort((a, b) => b.count - a.count);
  const silhouettes = silhouetteByClusters(analysis.clusters);
  const matrix = smellMatrix(packages, classMap);
  const worstCohesion = classes.length
    ? Math.max(0, 1 - Math.max(...classes.map((item) => number(item.coupling))) / Math.max(1, maxValues.coupling)).toFixed(2)
    : "0.00";
  const worstPackage = packageCounts.find((item) => item.count > 0)?.name ?? packages[0]?.name ?? "n/a";

  if (!classes.length) {
    return <EmptyPanel>No god class metrics were returned for this analysis.</EmptyPanel>;
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard icon={ShieldAlert} label="God classes detected" value={formatNumber(godClasses.length)} detail="Classes marked by the ML analysis" tone="rose" />
        <StatCard icon={Activity} label="Worst cohesion" value={worstCohesion} detail="Low value: responsibilities are too scattered" tone="amber" />
        <StatCard icon={Boxes} label="Worst package" value={worstPackage} detail="Highest god-class concentration" tone="indigo" />
      </div>

      <div className="grid gap-5">
        <ChartPanel title="God class score ranking">
          <div className="h-96">
            <Plot
              data={[
                {
                  type: "bar",
                  orientation: "h",
                  x: ranked.slice(0, 18).map((item) => item.god_score),
                  y: ranked.slice(0, 18).map((item) => item.name),
                  marker: { color: ranked.slice(0, 18).map((item) => item.god_score), colorscale: "Reds" },
                  customdata: ranked.slice(0, 18).map((item) => [classPackage(item), number(item.loc)]),
                  hovertemplate:
                    "%{y}<br>Score: %{x:.2f}<br>Package: %{customdata[0]}<br>LOC: %{customdata[1]}<extra></extra>",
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
                margin: { t: 8, r: 20, b: 52, l: 180 },
              }}
              config={chartConfig}
              className="h-full w-full"
              onClick={openCodeFromPlot(onOpenCode, "class", (point) => point?.y)}
              useResizeHandler
            />
          </div>
          <ChartNote>
            Bar length and color represent the god-class score. The dashed line marks the detection threshold ({GOD_CLASS_THRESHOLD}).
          </ChartNote>
        </ChartPanel>
      </div>

      <ChangeImpactRankingChart classes={classes} onOpenCode={onOpenCode} />

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartPanel title="God classes detected per package">
          <div className="h-80">
            <Plot
              data={[
                {
                  type: "bar",
                  orientation: "h",
                  y: packageCounts.map((item) => item.name),
                  x: packageCounts.map((item) => item.count),
                  marker: {
                    color: ["#4f46e5", "#7c3aed", "#0891b2", "#d97706", "#db2777", "#059669", "#475569"],
                  },
                  hovertemplate: "%{y}<br>God classes: %{x}<extra></extra>",
                },
              ]}
              layout={{
                ...compactLayout,
                xaxis: { title: "Detected god classes", dtick: 1, gridcolor: "#e2e8f0" },
                yaxis: { automargin: true, autorange: "reversed" },
                margin: { t: 8, r: 20, b: 48, l: 160 },
              }}
              config={chartConfig}
              className="h-full w-full"
              onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.y)}
              useResizeHandler
            />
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
                x: silhouettes.map((item) => `k=${item.k}`),
                y: silhouettes.map((item) => item.score),
                marker: {
                  color: silhouettes.map((item) => item.score),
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
            onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.y)}
            useResizeHandler
          />
        </div>
        <ChartNote>Peak silhouette suggests the best k for clustering method groups before god-class labelling.</ChartNote>
      </ChartPanel>

      <ChartPanel title="Package × smell heatmap">
        <div className="h-80">
          <Plot
            data={[
              {
                type: "heatmap",
                x: smellTypes,
                y: packages.map((item) => item.name),
                z: matrix,
                colorscale: [
                  [0, "#ede9fe"],
                  [0.45, "#8b5cf6"],
                  [1, "#312e81"],
                ],
                colorbar: { title: { text: "Detected<br>smells" } },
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
