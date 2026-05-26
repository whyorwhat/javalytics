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
  const coupling = packageCoupling(packages)
    .map((item) => ({
      ...item,
      total: item.afferent + item.efferent,
    }))
    .sort((a, b) => a.total - b.total);

  return (
    <ChartPanel title="Package coupling">
      <div className="h-80">
        <Plot
          data={[
            {
              type: "bar",
              orientation: "h",
              x: coupling.map((item) => item.total),
              y: coupling.map((item) => item.name),
              marker: { color: "#34768f" },
              customdata: coupling.map((item) => [item.afferent, item.efferent]),
              hovertemplate:
                "%{y}<br>Total coupling: %{x}<br>Incoming: %{customdata[0]}<br>Outgoing: %{customdata[1]}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            xaxis: { title: "Total dependency count", gridcolor: "#e2e8f0" },
            yaxis: { automargin: true },
            margin: { t: 8, r: 20, b: 58, l: 180 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.y)}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Higher values indicate packages with more incoming and outgoing dependency pressure.
      </ChartNote>
    </ChartPanel>
  );
}
