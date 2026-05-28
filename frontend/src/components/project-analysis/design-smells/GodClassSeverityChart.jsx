import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  classPackage,
  compactLayout,
  number,
  openCodeFromPlot,
} from "../analysisShared.jsx";

const SEVERITY_PALETTE = [
  [0, "#fee2e2"],
  [0.35, "#fb923c"],
  [0.7, "#dc2626"],
  [1, "#7f1d1d"],
];

function mean(values) {
  if (!values.length) {
    // Empty analyses should render an empty panel, not break the math.
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values, average) {
  if (!values.length) {
    return 0;
  }

  const variance = values.reduce((sum, value) => sum + (value - average) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function buildGodClassSeverity(classes) {
  const methodCounts = classes.map((item) => number(item.methods));
  const averageMethods = mean(methodCounts);
  const methodStdDev = standardDeviation(methodCounts, averageMethods);
  // The threshold is intentionally strict so only extreme method counts stand out.
  const threshold = averageMethods + 6 * methodStdDev;
  const normalizedThreshold = threshold > 0 ? threshold : 1;

  return classes
    .filter((item) => item.is_god_class)
    .map((item) => {
      const methods = number(item.methods);
      // Rank is "how far over the limit" this class is.
      const godRank = methods / normalizedThreshold;

      return {
        ...item,
        methods,
        god_rank: godRank,
        method_threshold: threshold,
        method_excess: methods - threshold,
      };
    })
    .sort((a, b) => b.god_rank - a.god_rank);
}

function targetLine(target) {
  if (target == null || target <= 0) {
    return { shapes: [], annotations: [] };
  }

  return {
    shapes: [{
      type: "line",
      x0: target,
      x1: target,
      yref: "paper",
      y0: 0,
      y1: 1,
      line: { color: "#111827", width: 1, dash: "dot" },
    }]
  };
}

export default function GodClassSeverityChart({ classes, targets = {}, onOpenCode }) {
  const godClasses = buildGodClassSeverity(classes);

  return (
    <ChartPanel
      title="God class severity ranking"
      description="Use this to prioritize oversized classes with too many responsibilities. A higher god rank means the class method count is farther beyond the project-specific threshold."
    >
      <div className="h-96">
        {godClasses.length ? (
          <Plot
            data={[
              {
                type: "bar",
                name: "",
                orientation: "h",
                x: godClasses.map((item) => item.god_rank),
                y: godClasses.map((item) => item.name),
                marker: {
                  color: godClasses.map((item) => item.god_rank),
                  colorscale: SEVERITY_PALETTE,
                  cmin: 1,
                  cmax: Math.max(...godClasses.map((item) => item.god_rank), 1),
                  line: { color: "#ffffff", width: 1 },
                },
                customdata: godClasses.map((item) => [
                  classPackage(item),
                  item.methods,
                  item.method_threshold,
                  item.method_excess,
                ]),
                hovertemplate:
                    "%{y}<br>Package: %{customdata[0]}<br>God rank: %{x:.2f}x threshold<br>Methods: %{customdata[1]}<br>Threshold: %{customdata[2]:.1f}<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              ...targetLine(targets.avg_god_class_severity),
              xaxis: {
                title: { text: "God rank (methods / threshold)", standoff: 18 },
                automargin: true,
                gridcolor: "#e2e8f0",
                zeroline: false,
              },
              yaxis: {
                title: { text: "Class", standoff: 18 },
                automargin: true,
                autorange: "reversed",
              },
              showlegend: false,
              margin: { t: 8, r: 24, b: 88, l: 180 },
            }}
            config={chartConfig}
            className="h-full w-full"
            onClick={openCodeFromPlot(onOpenCode, "class", (point) => point?.y)}
            useResizeHandler
          />
        ) : (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
            No god classes were detected in this analysis.
          </div>
        )}
      </div>
      <ChartNote>
        God rank compares each detected god class method count against the threshold μ(M) + 6σ(M),
        where M(C) is the set of methods in a class and M is the set of all methods across all classes.
        A value of 1.00x is exactly at the limit; higher values are more severe.
        The dotted line shows the global average across all projects imported in Javalytics.
      </ChartNote>
    </ChartPanel>
  );
}
