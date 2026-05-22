import { Boxes, Gauge, GitCommitHorizontal, Layers3, Ruler } from "lucide-react";
import {
  ChartNote,
  ChartPanel,
  EmptyPanel,
  Plot,
  StatCard,
  chartConfig,
  classComplexity,
  compactLayout,
  formatNumber,
  number,
  openCodeFromPlot,
  packageClassMap,
  packageCoupling,
  packageMaintainability,
  packageTestSplit,
  toComplexityScore
} from "./analysisShared.jsx";

export default function BaseMetricsTab({ analysis, onOpenCode }) {
  const classes = analysis.classes;
  const packages = analysis.packages;
  const packageNames = packages.map((item) => item.name);
  const packageLoc = packages.map((item) => item.total_loc);
  const totalLoc = analysis.summary.total_loc || classes.reduce((sum, item) => sum + number(item.loc), 0);
  const totalMethods = classes.reduce((sum, item) => sum + number(item.methods), 0);
  const avgComplexity = classes.length
    ? classes.reduce((sum, item) => sum + classComplexity(item), 0) / classes.length
    : 0;
  const avgComplexityScore = toComplexityScore(avgComplexity);
  const avgLocPerClass = packages.map((item) =>
    item.class_count ? Math.round(item.total_loc / item.class_count) : 0,
  );
  const classMap = packageClassMap(classes);
  const testSplit = packageTestSplit(packages, classMap);
  const coupling = packageCoupling(packages);
  const maintainability = packageMaintainability(packages);

  if (!classes.length) {
    return <EmptyPanel>No class metrics were returned for this analysis.</EmptyPanel>;
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard icon={Ruler} label="Lines of code" value={formatNumber(totalLoc)} detail="Total size of Java code analysed" />
        <StatCard icon={Boxes} label="Classes" value={formatNumber(classes.length)} detail="Main unit used to calculate smells and risk" tone="indigo" />
        <StatCard icon={Layers3} label="Packages" value={formatNumber(packages.length)} detail="Modular structure of the project" />
        <StatCard icon={GitCommitHorizontal} label="Methods" value={formatNumber(totalMethods)} detail="Base for structural metrics" tone="amber" />
        <StatCard
          icon={Gauge}
          label="Avg complexity"
          value={`${avgComplexityScore} / 10`}
          detail="1 = simple, 10 = complex."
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
                  values: [Math.max(totalLoc, packageLoc.reduce((sum, loc) => sum + loc, 0)), ...packageLoc],
                  textinfo: "label+value",
                  marker: {
                    colors: [0, ...packages.map((item) => item.avg_complexity ?? 0)],
                    colorscale: [
                      [0, "#ecfeff"],
                      [0.5, "#67e8f9"],
                      [1, "#155e75"],
                    ],
                    colorbar: { title: { text: "Avg<br>complexity" } },
                  },
                  hovertemplate:
                    "%{label}<br>LOC: %{value:,}<br>Avg class complexity: %{color:.1f}<extra></extra>",
                },
              ]}
              layout={{ ...compactLayout, margin: { t: 8, r: 8, b: 8, l: 8 } }}
              config={chartConfig}
              className="h-full w-full"
              onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.label, ["Project"])}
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
                  x: testSplit.map((item) => item.name),
                  y: testSplit.map((item) => item.production),
                  marker: { color: "#0891b2" },
                  hovertemplate: "%{x}<br>Production: %{y:,} LOC<extra></extra>",
                },
                {
                  type: "bar",
                  name: "Test",
                  x: testSplit.map((item) => item.name),
                  y: testSplit.map((item) => item.test),
                  marker: { color: "#7c3aed" },
                  hovertemplate: "%{x}<br>Test: %{y:,} LOC<extra></extra>",
                },
              ]}
              layout={{
                ...compactLayout,
                barmode: "stack",
                legend: { orientation: "h", x: 0, y: 1.14 },
                xaxis: { tickangle: -28, automargin: true },
                yaxis: { title: "Lines of code", gridcolor: "#e2e8f0" },
                margin: { t: 8, r: 20, b: 88, l: 58 },
              }}
              config={chartConfig}
              className="h-full w-full"
              onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.x)}
              useResizeHandler
            />
          </div>
          <ChartNote>Test LOC is derived from classes/packages whose name contains test.</ChartNote>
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
                margin: { t: 8, r: 20, b: 96, l: 58 },
              }}
              config={chartConfig}
              className="h-full w-full"
              onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.x)}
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
                  x: coupling.map((item) => item.name),
                  y: coupling.map((item) => item.afferent),
                  marker: { color: "#0e7490" },
                  hovertemplate: "%{x}<br>Incoming dependencies: %{y}<extra></extra>",
                },
                {
                  type: "bar",
                  name: "Efferent (depends on others)",
                  x: coupling.map((item) => item.name),
                  y: coupling.map((item) => item.efferent),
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
              onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.x)}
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
                x: maintainability.map((item) => item.name),
                y: maintainability.map((item) => item.maintainability),
                marker: {
                  color: maintainability.map((item) => item.maintainability),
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
            onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.x)}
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
