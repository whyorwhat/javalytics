import { ChartNote, ChartPanel, Plot, chartConfig, classComplexity, classPackage, compactLayout, number, openCodeFromPlot } from "../analysisShared.jsx";

const MAX_VISIBLE_CLASSES = 20;
const COMPLEXITY_PALETTE = [
  [0, "#dbeafe"],
  [0.35, "#38bdf8"],
  [0.65, "#f59e0b"],
  [1, "#be123c"],
];

function rankedComplexity(classes) {
  return [...classes]
    .map((item) => ({
      ...item,
      complexity: classComplexity(item),
      loc: number(item.loc),
    }))
    .sort((a, b) => b.complexity - a.complexity)
    .slice(0, MAX_VISIBLE_CLASSES);
}

export default function CyclomaticComplexityRankingChart({ classes, onOpenCode }) {
  const ranked = rankedComplexity(classes);
  const maxComplexity = Math.max(...ranked.map((item) => item.complexity), 1);
  const maxLoc = Math.max(...ranked.map((item) => item.loc), 1);

  return (
    <ChartPanel
      title="LOC vs cyclomatic complexity"
      description="Use this to find classes that are both large and complex. Large classes with high complexity are strong decomposition candidates because they mix size with many decision paths."
    >
      <div className="h-96">
        {ranked.length ? (
          <Plot
            data={[
              {
                type: "scatter",
                mode: "markers",
                name: "",
                x: ranked.map((item) => item.loc),
                y: ranked.map((item) => item.complexity),
                marker: {
                  size: ranked.map((item) => 12 + (item.loc / maxLoc) * 34),
                  color: ranked.map((item) => item.complexity),
                  colorscale: COMPLEXITY_PALETTE,
                  cmin: 1,
                  cmax: maxComplexity,
                  line: {
                    color: ranked.map((item) => (item.is_god_class ? "#be123c" : "#ffffff")),
                    width: ranked.map((item) => (item.is_god_class ? 2 : 1)),
                  },
                },
                customdata: ranked.map((item) => [
                  item.name,
                  classPackage(item),
                  item.complexity,
                  item.loc,
                  item.conditions,
                  item.loops,
                  item.exceptions,
                ]),
                hovertemplate:
                  "%{customdata[0]}<br>Package: %{customdata[1]}<br>LOC: %{customdata[3]}<br>Complexity: %{customdata[2]}<br>Conditions: %{customdata[4]}<br>Loops: %{customdata[5]}<br>Exceptions: %{customdata[6]}<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              xaxis: {
                title: { text: "Lines of code (class size)", standoff: 18 },
                automargin: true,
                gridcolor: "#e2e8f0",
                zeroline: false,
              },
              yaxis: {
                title: { text: "Cyclomatic complexity (decision paths)", standoff: 18 },
                automargin: true,
                gridcolor: "#e2e8f0",
                zeroline: false,
              },
              showlegend: false,
              margin: { t: 8, r: 24, b: 88, l: 104 },
            }}
            config={chartConfig}
            className="h-full w-full"
            onClick={openCodeFromPlot(onOpenCode, "class", (point) => point?.customdata?.[0])}
            useResizeHandler
          />
        ) : (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
            No class complexity metrics were returned for this analysis.
          </div>
        )}
      </div>
      <ChartNote>
        Top {MAX_VISIBLE_CLASSES} classes by cyclomatic complexity are shown. Larger bubbles have more LOC, while warmer colors (red) have more complexity.
      </ChartNote>
    </ChartPanel>
  );
}
