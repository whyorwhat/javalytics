import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  classPackage,
  compactLayout,
  number,
  openCodeFromPlot,
} from "../analysisShared.jsx";

export default function AverageClassSizeChart({ classes, packages, onOpenCode }) {
  const packageNames = packages.map((item) => item.name);

  return (
    <ChartPanel title="Class size spread by package">
      <div className="h-96">
        <Plot
          data={packageNames.map((packageName) => ({
            type: "box",
            name: packageName,
            y: classes
              .filter((item) => classPackage(item) === packageName)
              .map((item) => number(item.loc)),
            boxpoints: "outliers",
            marker: { color: "#34768f", opacity: 0.72 },
            line: { color: "#155e75" },
            hovertemplate: `${packageName}<br>Class LOC: %{y}<extra></extra>`,
          }))}
          layout={{
            ...compactLayout,
            xaxis: { tickangle: -28, automargin: true },
            yaxis: { title: "LOC per class", gridcolor: "#e2e8f0" },
            margin: { t: 8, r: 20, b: 96, l: 58 },
            showlegend: false,
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.x)}
          useResizeHandler
        />
      </div>
      <ChartNote>Wide boxes and high outliers reveal packages with uneven class sizes and possible god-class candidates.</ChartNote>
    </ChartPanel>
  );
}
