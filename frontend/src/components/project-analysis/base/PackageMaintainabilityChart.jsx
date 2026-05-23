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

  return (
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
  );
}
