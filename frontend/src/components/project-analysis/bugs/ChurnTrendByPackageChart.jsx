import {ChartNote, ChartPanel, Plot, chartConfig, churnTrend, compactLayout } from "../analysisShared.jsx";

const TREND_COLORS = ["#0891b2", "#7c3aed", "#ea580c"];

export default function ChurnTrendByPackageChart({ packages }) {
  const packageChurn = churnTrend(packages);

  return (
    <ChartPanel
      title="Class changes by package"
      description="Use this to spot packages that receive the most repeated class-level edits. More changes mean more opportunities to introduce errors."
    >
      <div className="h-80">
        <Plot
          data={[
            {
              type: "bar",
              x: packageChurn.map((item) => item.name),
              y: packageChurn.map((item) => item.churn),
              marker: { color: packageChurn.map((_, index) => TREND_COLORS[index % TREND_COLORS.length]) },
              hovertemplate: "%{x}<br>Class changes: %{y}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            xaxis: { title: "Package", gridcolor: "#e2e8f0" },
            yaxis: { title: "Class changes", gridcolor: "#e2e8f0" },
          }}
          config={chartConfig}
          className="h-full w-full"
          useResizeHandler
        />
      </div>
    </ChartPanel>
  );
}
