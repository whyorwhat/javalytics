import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  compactLayout,
  openCodeFromPlot,
} from "../analysisShared.jsx";

export default function AverageClassSizeChart({ packages, onOpenCode }) {
  const packageNames = packages.map((item) => item.name);
  const avgLocPerClass = packages.map((item) =>
    item.class_count ? Math.round(item.total_loc / item.class_count) : 0,
  );

  return (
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
  );
}
