import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  compactLayout,
  openCodeFromPlot,
  packageMaintainability,
} from "../analysisShared.jsx";

const MAX_VISIBLE_PACKAGES = 12;

function targetLine(target) {
  if (target == null) {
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

export default function PackageMaintainabilityChart({ classes, packages, targets = {}, onOpenCode }) {
  const maintainability = packageMaintainability(packages, classes);
  const sortedMaintainability = [...maintainability]
    .sort((a, b) => a.maintainability - b.maintainability)
    .slice(0, MAX_VISIBLE_PACKAGES)
    .sort((a, b) => b.maintainability - a.maintainability);

  return (
    <ChartPanel
      title="Package health score"
      description="Use this to prioritize the weakest packages for refactoring, testing, or closer inspection."
    >
      <div className="h-72">
        <Plot
          data={[
            {
              type: "bar",
              orientation: "h",
              x: sortedMaintainability.map((item) => item.maintainability),
              y: sortedMaintainability.map((item) => item.name),
              marker: {
                color: sortedMaintainability.map((item) => item.maintainability),
                colorscale: [
                  [0, "#9f1239"],
                  [0.5, "#fbbf24"],
                  [1, "#059669"],
                ],
                cmin: 40,
                cmax: 100,
              },
              customdata: sortedMaintainability.map((item) => [
                item.complexity_penalty,
                item.size_penalty,
                item.coupling_penalty,
                item.churn_penalty,
                item.bug_risk_penalty,
              ]),
              hovertemplate:
                "%{y}<br>Health score: %{x}<br>Complexity penalty: %{customdata[0]}<br>Size penalty: %{customdata[1]}<br>Coupling penalty: %{customdata[2]}<br>Churn penalty: %{customdata[3]}<br>Bug risk penalty: %{customdata[4]}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            ...targetLine(targets.avg_package_health_score),
            xaxis: {
              title: { text: "Health score", standoff: 18 },
              range: [0, 100],
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            yaxis: {
              title: { text: "Package", standoff: 18 },
              automargin: true,
            },
            margin: { t: 8, r: 20, b: 88, l: 180 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.y)}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Bottom {MAX_VISIBLE_PACKAGES} packages by health score are shown. Score combines normalized
        complexity, average class size, real package coupling, churn, and predicted bug risk. Lower scores
        indicate stronger refactoring candidates.
        The dotted line shows the global average across all projects imported in Javalytics.
      </ChartNote>
    </ChartPanel>
  );
}
