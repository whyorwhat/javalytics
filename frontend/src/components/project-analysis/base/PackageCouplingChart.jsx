import {
  ChartNote,
  ChartPanel,
  EmptyPanel,
  Plot,
  chartConfig,
  compactLayout,
  openCodeFromPlot,
  packageIncomingUsage,
} from "../analysisShared.jsx";

const MAX_VISIBLE_PACKAGES = 12;

function targetLine(target) {
  if (target == null) {
    return { shapes: [], annotations: [] };
  }

  return {
    shapes: [{
      type: "line",
      x0: target,
      x1: target,
      yref: "paper",
      y0: 0,
      y1: 1,
      line: { color: "#111827", width: 1, dash: "dot" },
    }]
  };
}

export default function PackageCouplingChart({ classes, packages, targets = {}, onOpenCode }) {
  const coupling = packageIncomingUsage(packages, classes)
    .sort((a, b) => b.usedByPackageCount - a.usedByPackageCount)
    .slice(0, MAX_VISIBLE_PACKAGES)
    .sort((a, b) => a.usedByPackageCount - b.usedByPackageCount);
  const hasCoupling = coupling.some((item) => item.usedByPackageCount > 0);

  return (
    <ChartPanel
      title="Package coupling"
      description="Find the most change-risky packages, where refactor may cause more damage to other parts of the codebase."
    >
      {!hasCoupling ? (
        <EmptyPanel>No cross-package class dependencies were detected.</EmptyPanel>
      ) : (
      <div className="h-80">
        <Plot
          data={[
            {
              type: "bar",
              orientation: "h",
              x: coupling.map((item) => item.usedByPackageCount),
              y: coupling.map((item) => item.name),
              marker: { color: "#34768f" },
              customdata: coupling.map((item) => [item.name, item.usedByPackageCount]),
              hovertemplate:
                "%{customdata[0]}<br>Used by %{customdata[1]} other package(s)<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            ...targetLine(targets.avg_package_coupling),
            xaxis: {
              title: { text: "Packages using classes from this package", standoff: 18 },
              automargin: true,
              gridcolor: "#e2e8f0",
              dtick: 1,
            },
            yaxis: {
              title: { text: "Package", standoff: 18 },
              automargin: true,
            },
            margin: { t: 8, r: 20, b: 88, l: 180 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.customdata?.[0] ?? point?.y)}
          useResizeHandler
        />
      </div>
      )}
      <ChartNote>
        Top {MAX_VISIBLE_PACKAGES} packages are ranked by how many other packages use classes from them.
        Multiple class references from the same package count once. The dotted line shows the global average across all projects imported in Javalytics.
      </ChartNote>
    </ChartPanel>
  );
}
