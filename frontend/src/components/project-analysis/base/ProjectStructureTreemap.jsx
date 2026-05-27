import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  compactLayout,
  number,
  openCodeFromPlot,
} from "../analysisShared.jsx";

export default function ProjectStructureTreemap({ classes, packages, summary, onOpenCode }) {
  const packageNames = packages.map((item) => item.name);
  const packageLoc = packages.map((item) => item.total_loc);
  // Fall back to class LOC when the summary does not include a project total.
  const totalLoc = summary.total_loc || classes.reduce((sum, item) => sum + number(item.loc), 0);

  return (
    <ChartPanel
      title="Project structure treemap"
      description="Check the overall structure scale of your project."
    >
      <div className="h-96">
        <Plot
          data={[
            {
              type: "treemap",
              branchvalues: "total",
              labels: ["Project", ...packageNames],
              parents: ["", ...packages.map(() => "Project")],
              // Plotly expects the root to be at least as large as its children.
              values: [Math.max(totalLoc, packageLoc.reduce((sum, loc) => sum + loc, 0)), ...packageLoc],
              textinfo: "label+value",
              marker: {
                colors: [0, ...packages.map((item) => item.avg_complexity ?? 0)],
                colorscale: [
                  [0, "#ecfeff"],
                  [0.5, "#67e8f9"],
                  [1, "#155e75"],
                ],
                colorbar: { title: { text: "Avg<br>complexity" } },
              },
              hovertemplate:
                "%{label}<br>LOC: %{value:,}<br>Avg class complexity: %{color:.1f}<extra></extra>",
            },
          ]}
          layout={{ ...compactLayout, margin: { t: 8, r: 8, b: 8, l: 8 } }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.label, ["Project"])}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Rectangle size represents LOC. Color represents average class complexity in that package.
      </ChartNote>
    </ChartPanel>
  );
}
