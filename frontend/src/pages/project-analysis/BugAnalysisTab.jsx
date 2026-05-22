import { AlertTriangle, Bug, GitCommitHorizontal } from "lucide-react";
import {
  ChartNote,
  ChartPanel,
  EmptyPanel,
  Plot,
  RiskBadge,
  StatCard,
  chartConfig,
  classComplexity,
  classKey,
  classPackage,
  compactLayout,
  churnTrend,
  formatNumber,
  number,
  openCodeFromPlot,
  percent
} from "./analysisShared.jsx";

export default function BugAnalysisTab({ analysis, onOpenCode }) {
  const classes = analysis.classes.filter((item) => item.bug_probability != null);
  const packages = analysis.packages;
  const withChurn = classes.map((item) => ({
    ...item,
    churn: Math.round((number(item.loc) / 12 + classComplexity(item) * 3) * (1 + number(item.bug_probability))),
  }));
  const riskyClasses = [...withChurn].sort((a, b) => number(b.bug_probability) - number(a.bug_probability));
  const riskBuckets = [
    { label: "Low", range: "0-35%", color: "#10b981", count: classes.filter((item) => number(item.bug_probability) < 0.35).length },
    { label: "Medium", range: "35-65%", color: "#f59e0b", count: classes.filter((item) => number(item.bug_probability) >= 0.35 && number(item.bug_probability) < 0.65).length },
    { label: "High", range: "65-80%", color: "#f97316", count: classes.filter((item) => number(item.bug_probability) >= 0.65 && number(item.bug_probability) < 0.8).length },
    { label: "Critical", range: "80-100%", color: "#e11d48", count: classes.filter((item) => number(item.bug_probability) >= 0.8).length },
  ];
  const highRisk = classes.filter((item) => number(item.bug_probability) >= 0.65).length;
  const avgRisk = classes.length
    ? classes.reduce((sum, item) => sum + number(item.bug_probability), 0) / classes.length
    : 0;
  const highestChurnClass = [...withChurn].sort((a, b) => b.churn - a.churn)[0];
  const packageTrend = churnTrend(packages);
  const trendPackages = Object.keys(packageTrend[0] ?? {}).filter((key) => key !== "month");
  const trendColors = ["#0891b2", "#7c3aed", "#ea580c"];

  if (!classes.length) {
    return <EmptyPanel>No bug probability metrics were returned for this analysis.</EmptyPanel>;
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <StatCard icon={Bug} label="High-risk classes" value={formatNumber(highRisk)} detail="Bug probability above 65%" tone="rose" />
        <StatCard icon={GitCommitHorizontal} label="Highest churn" value={formatNumber(highestChurnClass?.churn)} detail={`Edits focused on ${highestChurnClass?.name ?? "n/a"}`} tone="amber" />
        <StatCard icon={AlertTriangle} label="Avg bug probability" value={percent(avgRisk)} detail="Analysed class average" tone="indigo" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.05fr_0.95fr]">
        <ChartPanel title="Churn vs complexity risk map">
          <div className="h-96">
            <Plot
              data={[
                {
                  type: "scatter",
                  mode: "markers",
                  x: withChurn.map((item) => item.churn),
                  y: withChurn.map((item) => classComplexity(item)),
                  text: withChurn.map((item) => item.name),
                  marker: {
                    size: withChurn.map((item) => Math.max(16, Math.min(52, number(item.loc) / 24))),
                    color: withChurn.map((item) => number(item.bug_probability)),
                    colorscale: "YlOrRd",
                    colorbar: { title: { text: "Bug<br>probability" }, tickformat: ".0%" },
                    opacity: 0.84,
                    line: { color: "#ffffff", width: 1 },
                  },
                  customdata: withChurn.map((item) => number(item.bug_probability)),
                  hovertemplate:
                    "%{text}<br>Churn: %{x}<br>Complexity: %{y}<br>Bug probability: %{customdata:.0%}<extra></extra>",
                },
              ]}
              layout={{
                ...compactLayout,
                xaxis: { title: "Code churn", gridcolor: "#e2e8f0" },
                yaxis: { title: "Complexity", gridcolor: "#e2e8f0" },
              }}
              config={chartConfig}
              className="h-full w-full"
              onClick={openCodeFromPlot(onOpenCode, "class", (point) => point?.text)}
              useResizeHandler
            />
          </div>
          <ChartNote>
            X is code churn, Y is complexity, bubble size is LOC, and color is predicted bug probability.
          </ChartNote>
        </ChartPanel>

        <ChartPanel title="Project bug risk overview">
          <div className="h-96">
            <Plot
              data={[
                {
                  type: "pie",
                  hole: 0.58,
                  labels: riskBuckets.map((item) => `${item.label} risk`),
                  values: riskBuckets.map((item) => item.count),
                  marker: { colors: riskBuckets.map((item) => item.color), line: { color: "#ffffff", width: 3 } },
                  textinfo: "label+percent",
                  textposition: "outside",
                  customdata: riskBuckets.map((item) => item.range),
                  hovertemplate: "%{label}<br>Classes: %{value}<br>Probability range: %{customdata}<extra></extra>",
                  sort: false,
                },
              ]}
              layout={{
                ...compactLayout,
                showlegend: true,
                legend: { orientation: "h", x: 0, y: -0.08 },
                margin: { t: 18, r: 24, b: 64, l: 24 },
                annotations: [{ text: "Risk<br>mix", showarrow: false, font: { size: 18, color: "#0f172a" } }],
              }}
              config={chartConfig}
              className="h-full w-full"
              onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.data?.name || point?.fullData?.name)}
              useResizeHandler
            />
          </div>
          <ChartNote>
            Groups classes by predicted bug probability to give a quick overall quality check.
          </ChartNote>
        </ChartPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
        <ChartPanel title="Churn trend by package">
          <div className="h-80">
            <Plot
              data={trendPackages.map((packageName, index) => ({
                type: "scatter",
                mode: "lines+markers",
                name: packageName,
                x: packageTrend.map((item) => item.month),
                y: packageTrend.map((item) => item[packageName]),
                line: { color: trendColors[index % trendColors.length], width: 3 },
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

        <ChartPanel title="Top risky classes">
          <div className="overflow-x-auto rounded-md border border-slate-200">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-slate-100 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-4 py-3">Complexity</th>
                  <th className="px-4 py-3">Bug probability</th>
                  <th className="px-4 py-3">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {riskyClasses.slice(0, 8).map((item) => (
                  <tr
                    className="cursor-pointer hover:bg-slate-50"
                    key={classKey(item)}
                    onClick={() => onOpenCode?.("class", item.name)}
                  >
                    <td className="px-4 py-3 font-medium text-slate-950">{item.name}</td>
                    <td className="px-4 py-3 text-slate-600">{classPackage(item)}</td>
                    <td className="px-4 py-3 text-slate-600">{classComplexity(item)}</td>
                    <td className="px-4 py-3 text-slate-600">{percent(item.bug_probability)}</td>
                    <td className="px-4 py-3"><RiskBadge value={item.bug_probability} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartPanel>
      </div>
    </div>
  );
}
