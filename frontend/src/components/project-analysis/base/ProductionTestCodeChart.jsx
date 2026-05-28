import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  compactLayout,
  packageClassMap,
  packageTestSplit,
} from "../analysisShared.jsx";

const MAX_VISIBLE_PACKAGES = 12;

export default function ProductionTestCodeChart({ classes, packages, onOpenCode }) {
  const testSplit = packageTestSplit(packages, packageClassMap(classes))
    .sort((a, b) => (b.production + b.test) - (a.production + a.test))
    .slice(0, MAX_VISIBLE_PACKAGES);

  return (
    <ChartPanel
      title="Production vs test code by package"
      description="Check which packages are better covered and which may need more testing implemented."
    >
      <div className="h-80">
        <Plot
          data={[
            {
              type: "bar",
              name: "Production",
              x: testSplit.map((item) => item.name),
              y: testSplit.map((item) => item.production),
              customdata: testSplit.map((item) => item.productionDirectory),
              marker: { color: "#0891b2" },
              hovertemplate: "%{x}<br>Production: %{y:,} LOC<extra></extra>",
            },
            {
              type: "bar",
              name: "Test",
              x: testSplit.map((item) => item.name),
              y: testSplit.map((item) => item.test),
              customdata: testSplit.map((item) => item.testDirectory),
              marker: { color: "#7c3aed" },
              hovertemplate: "%{x}<br>Test: %{y:,} LOC<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            barmode: "group",
            legend: { orientation: "h", x: 0, y: 1.14 },
            xaxis: {
              title: { text: "Package", standoff: 18 },
              showticklabels: false,
              ticks: "",
              automargin: true,
            },
            yaxis: {
              title: { text: "Lines of code (LOC)", standoff: 18 },
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            margin: { t: 8, r: 20, b: 70, l: 82 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={(event) => {
            const point = event.points?.[0];
            if (point?.x) {
              const packageSplit = testSplit[point.pointIndex ?? point.pointNumber];
              const directory = point.data?.name === "Test"
                ? packageSplit?.testDirectory
                : packageSplit?.productionDirectory;

              onOpenCode?.("package", point.x, directory ?? point.customdata);
            }
          }}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Top {MAX_VISIBLE_PACKAGES} packages by combined production and test LOC are shown. Test LOC is
        derived from test source roots, test packages, or classes ending in Test.
      </ChartNote>
    </ChartPanel>
  );
}
