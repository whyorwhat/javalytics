import {ChartNote, ChartPanel, Plot, chartConfig, classComplexity, compactLayout, number, openCodeFromPlot } from "../analysisShared.jsx";

const COMPLEXITY_THRESHOLD = 10;
const HIGH_COMPLEXITY_THRESHOLD = 20;
const VERY_HIGH_COMPLEXITY_THRESHOLD = 40;

export default function ChurnComplexityRiskMap({ classes, onOpenCode }) {
  // This chart is mainly for spotting classes that are both hard to change and
  // changed often.
  return (
    <ChartPanel
      title="Churn vs complexity risk map"
      description="Look for classes toward the upper-right: high complexity is dangerous, and frequent changes make that danger more urgent. High churn with low complexity is usually less concerning."
    >
      <div className="h-96">
        <Plot
          data={[
            {
              type: "scatter",
              mode: "markers",
              x: classes.map((item) => number(item.churn)),
              y: classes.map((item) => classComplexity(item)),
              text: classes.map((item) => item.name),
              marker: {
                size: 14,
                color: classes.map((item) => classComplexity(item)),
                colorscale: [
                  [0, "#16a34a"],
                  [COMPLEXITY_THRESHOLD / VERY_HIGH_COMPLEXITY_THRESHOLD, "#16a34a"],
                  [HIGH_COMPLEXITY_THRESHOLD / VERY_HIGH_COMPLEXITY_THRESHOLD, "#facc15"],
                  [0.75, "#ea580c"],
                  [1, "#7f1d1d"],
                ],
                cmin: 0,
                cmax: VERY_HIGH_COMPLEXITY_THRESHOLD,
                colorbar: { title: { text: "Cyclomatic<br>complexity" } },
                opacity: 0.82,
                line: { color: "#ffffff", width: 1 },
              },
              customdata: classes.map((item) => number(item.bug_probability)),
              hovertemplate:
                "%{text}<br>Churn: %{x}<br>Complexity: %{y}<br>Bug probability: %{customdata:.0%}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            xaxis: {
              title: { text: "Code churn (commits touching class)", standoff: 18 },
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            yaxis: {
              title: { text: "Cyclomatic complexity (decision paths)", standoff: 18 },
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            margin: { t: 28, r: 20, b: 88, l: 104 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "class", (point) => point?.text)}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Churn counts imported Git commits that changed each class; color shows cyclomatic complexity.
      </ChartNote>
    </ChartPanel>
  );
}
