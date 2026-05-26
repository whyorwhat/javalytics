import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  compactLayout,
  openCodeFromPlot,
  packageMaintainability,
} from "../analysisShared.jsx";

export default function PackageMaintainabilityChart({ packages, onOpenCode }) {
  const maintainability = packageMaintainability(packages);
  const sortedMaintainability = [...maintainability].sort((a, b) => a.maintainability - b.maintainability);

  return (
    <ChartPanel title="Estimated maintainability by package">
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
                cmax: 90,
              },
              hovertemplate: "%{y}<br>Maintainability index: %{x}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            shapes: [
              {
                type: "line",
                yref: "paper",
                x0: 65,
                x1: 65,
                y0: 0,
                y1: 1,
                line: { color: "#94a3b8", width: 1, dash: "dash" },
              },
            ],
            annotations: [
              {
                yref: "paper",
                x: 65,
                y: 1,
                xanchor: "left",
                yanchor: "top",
                text: "Target threshold",
                showarrow: false,
                font: { size: 11, color: "#64748b" },
              },
            ],
            xaxis: { title: "Maintainability index", range: [35, 95], gridcolor: "#e2e8f0" },
            yaxis: { automargin: true },
            margin: { t: 8, r: 20, b: 58, l: 180 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.y)}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Derived from complexity and risk signals. Packages below the dashed line are good refactor candidates.
      </ChartNote>
    </ChartPanel>
  );
}
