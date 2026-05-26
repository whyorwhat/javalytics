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

export default function PackageSmellHeatmap({ classes, packages }) {
  const matrix = smellMatrix(packages, packageClassMap(classes));

  return (
    <ChartPanel title="Package × smell heatmap">
      <div className="h-80">
        <Plot
          data={[
            {
              type: "heatmap",
              x: smellTypes,
              y: packages.map((item) => item.name),
              z: matrix,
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
            xaxis: { automargin: true },
            yaxis: { automargin: true },
          }}
          config={chartConfig}
          className="h-full w-full"
          useResizeHandler
        />
      </div>
      <ChartNote>
        Each cell is a raw class count. Large, many-method, high-complexity, and high-coupling classes use the project-wide 75th percentile as the threshold.
      </ChartNote>
    </ChartPanel>
  );
}
