import {
  ChartNote,
  ChartPanel,
  EmptyPanel,
  Plot,
  chartConfig,
  compactLayout,
  openCodeFromPlot,
  packageCoupling,
} from "../analysisShared.jsx";

export default function PackageCouplingChart({ classes, packages, onOpenCode }) {
  const coupling = packageCoupling(packages, classes)
    .map((item) => ({
      ...item,
      total: item.afferent + item.efferent,
    }))
    .sort((a, b) => a.total - b.total);
  const hasCoupling = coupling.some((item) => item.total > 0);

  return (
    <ChartPanel title="Package coupling">
      {!hasCoupling ? (
        <EmptyPanel>No cross-package class dependencies were detected.</EmptyPanel>
      ) : (
      <div className="h-80">
        <Plot
          data={[
            {
              type: "bar",
              orientation: "h",
              x: coupling.map((item) => item.total),
              y: coupling.map((item) => item.name),
              marker: { color: "#34768f" },
              customdata: coupling.map((item) => [item.name, item.afferent, item.efferent]),
              hovertemplate:
                "%{customdata[0]}<br>Total coupling: %{x}<br>Incoming: %{customdata[1]}<br>Outgoing: %{customdata[2]}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            xaxis: { title: "Cross-package references (incoming + outgoing)", gridcolor: "#e2e8f0" },
            yaxis: { automargin: true },
            margin: { t: 8, r: 20, b: 58, l: 180 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.customdata?.[0] ?? point?.y)}
          useResizeHandler
        />
      </div>
      )}
      <ChartNote>
        Coupling is calculated from class references in the repository. Incoming means classes in other packages use this package; outgoing means classes in this package use other packages.
      </ChartNote>
    </ChartPanel>
  );
}
