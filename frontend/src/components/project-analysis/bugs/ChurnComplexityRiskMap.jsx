import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  classComplexity,
  compactLayout,
  number,
  openCodeFromPlot,
} from "../analysisShared.jsx";

export default function ChurnComplexityRiskMap({ classes, onOpenCode }) {
  return (
    <ChartPanel title="Churn vs complexity risk map">
      <div className="h-96">
        <Plot
          data={[
            {
              type: "scatter",
              mode: "markers",
              x: classes.map((item) => item.churn),
              y: classes.map((item) => classComplexity(item)),
              text: classes.map((item) => item.name),
              marker: {
                size: classes.map((item) => Math.max(16, Math.min(52, number(item.loc) / 24))),
                color: classes.map((item) => number(item.bug_probability)),
                colorscale: "YlOrRd",
                colorbar: { title: { text: "Bug<br>probability" }, tickformat: ".0%" },
                opacity: 0.84,
                line: { color: "#ffffff", width: 1 },
              },
              customdata: classes.map((item) => number(item.bug_probability)),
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
  );
}
