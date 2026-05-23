import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  compactLayout,
  openCodeFromPlot,
  packageCoupling,
} from "../analysisShared.jsx";

export default function PackageCouplingChart({ packages, onOpenCode }) {
  const coupling = packageCoupling(packages);

  return (
    <ChartPanel title="Package coupling (afferent vs efferent)">
      <div className="h-80">
        <Plot
          data={[
            {
              type: "bar",
              name: "Afferent (used by others)",
              x: coupling.map((item) => item.name),
              y: coupling.map((item) => item.afferent),
              marker: { color: "#0e7490" },
              hovertemplate: "%{x}<br>Incoming dependencies: %{y}<extra></extra>",
            },
            {
              type: "bar",
              name: "Efferent (depends on others)",
              x: coupling.map((item) => item.name),
              y: coupling.map((item) => item.efferent),
              marker: { color: "#ea580c" },
              hovertemplate: "%{x}<br>Outgoing dependencies: %{y}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            barmode: "group",
            legend: { orientation: "h", x: 0, y: 1.14 },
            xaxis: { tickangle: -28, automargin: true },
            yaxis: { title: "Dependency count", gridcolor: "#e2e8f0" },
            margin: { t: 8, r: 20, b: 88, l: 58 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.x)}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Packages with high efferent coupling are fragile change points; high afferent packages are shared foundations.
      </ChartNote>
    </ChartPanel>
  );
}
