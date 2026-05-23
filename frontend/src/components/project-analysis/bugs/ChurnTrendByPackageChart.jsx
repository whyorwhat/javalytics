import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  churnTrend,
  compactLayout,
} from "../analysisShared.jsx";

const TREND_COLORS = ["#0891b2", "#7c3aed", "#ea580c"];

export default function ChurnTrendByPackageChart({ packages }) {
  const packageTrend = churnTrend(packages);
  const trendPackages = Object.keys(packageTrend[0] ?? {}).filter((key) => key !== "month");

  return (
    <ChartPanel title="Churn trend by package">
      <div className="h-80">
        <Plot
          data={trendPackages.map((packageName, index) => ({
            type: "scatter",
            mode: "lines+markers",
            name: packageName,
            x: packageTrend.map((item) => item.month),
            y: packageTrend.map((item) => item[packageName]),
            line: { color: TREND_COLORS[index % TREND_COLORS.length], width: 3 },
          }))}
          layout={{
            ...compactLayout,
            legend: { orientation: "h", x: 0, y: 1.16 },
            xaxis: { title: "Month", gridcolor: "#e2e8f0" },
            yaxis: { title: "Changed lines", gridcolor: "#e2e8f0" },
          }}
          config={chartConfig}
          className="h-full w-full"
          useResizeHandler
        />
      </div>
      <ChartNote>
        Each line shows changed lines over time for one package.
      </ChartNote>
    </ChartPanel>
  );
}
