import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  compactLayout,
  openCodeFromPlot,
  packageMaintainability,
} from "../analysisShared.jsx";

export default function PackageMaintainabilityChart({ classes, packages, onOpenCode }) {
  const maintainability = packageMaintainability(packages, classes);
  const sortedMaintainability = [...maintainability].sort((a, b) => a.maintainability - b.maintainability);

  return (
    <ChartPanel title="Package health score">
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
            shapes: [
              {
                type: "line",
                yref: "paper",
                x0: 70,
                x1: 70,
                y0: 0,
                y1: 1,
                line: { color: "#94a3b8", width: 1, dash: "dash" },
              },
            ],
            annotations: [
              {
                yref: "paper",
                x: 70,
                y: 1,
                xanchor: "left",
                yanchor: "top",
                text: "Healthy threshold",
                showarrow: false,
                font: { size: 11, color: "#64748b" },
              },
            ],
            xaxis: {
              range: [0, 100],
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            yaxis: { automargin: true },
            margin: { t: 8, r: 20, b: 88, l: 180 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.y)}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Score combines normalized complexity, average class size, real package coupling, churn, and predicted bug risk. Lower scores indicate stronger refactoring candidates.
      </ChartNote>
    </ChartPanel>
  );
}
