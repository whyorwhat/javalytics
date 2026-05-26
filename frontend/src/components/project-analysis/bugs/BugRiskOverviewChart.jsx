import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  compactLayout,
  number,
  openCodeFromPlot,
} from "../analysisShared.jsx";

function riskBuckets(classes) {
  return [
    { label: "Low", range: "0-35%", color: "#10b981", count: classes.filter((item) => number(item.bug_probability) < 0.35).length },
    { label: "Medium", range: "35-65%", color: "#f59e0b", count: classes.filter((item) => number(item.bug_probability) >= 0.35 && number(item.bug_probability) < 0.65).length },
    { label: "High", range: "65-80%", color: "#f97316", count: classes.filter((item) => number(item.bug_probability) >= 0.65 && number(item.bug_probability) < 0.8).length },
    { label: "Critical", range: "80-100%", color: "#e11d48", count: classes.filter((item) => number(item.bug_probability) >= 0.8).length },
  ];
}

export default function BugRiskOverviewChart({ classes, onOpenCode }) {
  const buckets = riskBuckets(classes);
  const total = buckets.reduce((sum, item) => sum + item.count, 0);
  const bucketPercent = (count) => {
    if (!total) {
      return "0%";
    }

    const value = (count / total) * 100;
    return `${value < 1 && value > 0 ? value.toFixed(1) : Math.round(value)}%`;
  };

  return (
    <ChartPanel
      title="Project bug risk overview"
      description="Distribution of bug risks across the project. High bug probability means the class should be tested and reviewed."
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {buckets.map((item) => (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2" key={item.label}>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
              <span className="text-sm font-semibold text-slate-700">{item.label}</span>
            </div>
            <p className="mt-1 text-lg font-semibold text-slate-950">{bucketPercent(item.count)}</p>
            <p className="text-xs text-slate-500">{item.count.toLocaleString()} classes</p>
          </div>
        ))}
      </div>

      <div className="mt-4 h-[26rem]">
        <Plot
          data={[
            {
              type: "pie",
              hole: 0.58,
              automargin: true,
              labels: buckets.map((item) => `${item.label} risk`),
              values: buckets.map((item) => item.count),
              marker: { colors: buckets.map((item) => item.color), line: { color: "#ffffff", width: 3 } },
              textinfo: "none",
              customdata: buckets.map((item) => item.range),
              hovertemplate: "%{label}<br>Classes: %{value}<br>Probability range: %{customdata}<extra></extra>",
              sort: false,
            },
          ]}
          layout={{
            ...compactLayout,
            showlegend: true,
            legend: { orientation: "h", x: 0, y: -0.08 },
            margin: { t: 18, r: 32, b: 64, l: 32 },
            annotations: [{ text: "Risk<br>mix", showarrow: false, font: { size: 18, color: "#0f172a" } }],
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.data?.name || point?.fullData?.name)}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Buckets are based only on predicted bug probability.
      </ChartNote>
    </ChartPanel>
  );
}
