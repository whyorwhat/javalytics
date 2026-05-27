import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  compactLayout,
  packageClassMap,
  smellMatrix,
  smellTypes,
} from "../analysisShared.jsx";

const MAX_VISIBLE_PACKAGES = 12;

export default function PackageSmellHeatmap({ classes, packages }) {
  const matrixRows = smellMatrix(packages, packageClassMap(classes))
    .map((row, index) => ({
      name: packages[index]?.name ?? "n/a",
      values: row,
      total: row.reduce((sum, value) => sum + value, 0),
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, MAX_VISIBLE_PACKAGES);

  return (
    <ChartPanel title="Package × smell heatmap">
      <div className="h-80">
        <Plot
          data={[
            {
              type: "heatmap",
              x: smellTypes,
              y: matrixRows.map((item) => item.name),
              z: matrixRows.map((item) => item.values),
              colorscale: [
                [0, "#ede9fe"],
                [0.45, "#8b5cf6"],
                [1, "#312e81"],
              ],
              colorbar: { title: { text: "Detected<br>smells" } },
              hovertemplate: "%{y}<br>%{x}: %{z}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            xaxis: {
              title: { text: "Smell type", standoff: 18 },
              automargin: true,
            },
            yaxis: {
              title: { text: "Package", standoff: 18 },
              autorange: "reversed",
              automargin: true,
            },
          }}
          config={chartConfig}
          className="h-full w-full"
          useResizeHandler
        />
      </div>
      <ChartNote>
        Top {MAX_VISIBLE_PACKAGES} packages by summed god class, large class, many methods, and high
        complexity counts are shown. Highest totals appear first.
      </ChartNote>
    </ChartPanel>
  );
}
