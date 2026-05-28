import {ChartPanel, Plot, chartConfig, churnTrend, compactLayout } from "../analysisShared.jsx";

const BAR_COLOR = "#0891b2";

export default function ChangeTrendByPackageChart({ packages }) {
  const packageChurn = churnTrend(packages);

  return (
      <ChartPanel
          title="Most frequently changed packages"
          description="Use this to spot packages with the most repeated class-level edits. More changes mean more opportunities to introduce errors."
      >
      <div className="h-80">
        <Plot
          data={[
            {
              type: "bar",
              x: packageChurn.map((_, index) => index + 1),
              y: packageChurn.map((item) => item.churn),
              customdata: packageChurn.map((item) => item.name),
              marker: { color: BAR_COLOR },
              hovertemplate: "%{customdata}<br>Class changes: %{y}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            xaxis: {
              title: { text: "Package", standoff: 18 },
              showticklabels: false,
              ticks: "",
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            yaxis: {
              title: { text: "Total class changes (count)", standoff: 18 },
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            margin: { t: 28, r: 20, b: 96, l: 88 },
          }}
          config={chartConfig}
          className="h-full w-full"
          useResizeHandler
        />
      </div>
    </ChartPanel>
  );
}
