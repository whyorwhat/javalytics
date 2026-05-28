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

export default function ProductionTestCodeChart({ classes, packages, targets = {}, onOpenCode }) {
  const testSplit = packageTestSplit(packages, packageClassMap(classes))
      .map((item) => ({
        ...item,
        hasTestPackage: item.test > 0,
        relativeDifference: item.production + item.test
            ? (item.test - item.production) / (item.production + item.test)
            : 0,
      }))
      .sort((a, b) =>
          a.relativeDifference - b.relativeDifference ||
          (b.production + b.test) - (a.production + a.test),
      )
      .slice(0, MAX_VISIBLE_PACKAGES);
  const targetBalance = targets.avg_package_test_balance == null
      ? null
      : targets.avg_package_test_balance * 100;

  return (
      <ChartPanel
          title="Production vs test code by package"
          description="Compare production and test code for each package to inspect under-tested packages.
          Unit tests usually share the same name.
          Green bars have more test-code than production-code (over-tested, which is good), while red bars are under-tested."
      >
        {testSplit.length ? (
            <div className="h-80">
              <Plot
                  data={[
                    {
                      type: "bar",
                      orientation: "h",
                      name: "Relative test balance",
                      x: testSplit.map((item) => item.hasTestPackage ? item.relativeDifference * 100 : 0),
                      y: testSplit.map((item) => item.name),
                      text: testSplit.map((item) => item.hasTestPackage ? "" : "No test package"),
                      textposition: "outside",
                      cliponaxis: false,
                      customdata: testSplit.map((item) => [
                        item.productionPackage,
                        item.testPackage,
                        item.production,
                        item.test,
                        item.testDirectory,
                        item.relativeDifference * 100,
                      ]),
                      marker: {
                        color: testSplit.map((item) => {
                          if (!item.hasTestPackage) {
                            return "rgba(220,38,38,0)";
                          }

                          return item.relativeDifference >= 0 ? "#16a34a" : "#dc2626";
                        }),
                      },
                      hovertemplate:
                          "Production package: %{customdata[0]}<br>Test package: %{customdata[1]}<br>Production LOC: %{customdata[2]:,}<br>Test LOC: %{customdata[3]:,}<br>Relative balance: %{customdata[5]:.1f}%<extra></extra>",
                    },
                  ]}
                  layout={{
                    ...compactLayout,
                    showlegend: false,
                    shapes: targetBalance == null ? [] : [
                      {
                        type: "line",
                        x0: targetBalance,
                        x1: targetBalance,
                        yref: "paper",
                        y0: 0,
                        y1: 1,
                        line: { color: "#111827", width: 1, dash: "dot" },
                      },
                    ],
                    xaxis: {
                      title: { text: "Relative test balance", standoff: 18 },
                      automargin: true,
                      gridcolor: "#e2e8f0",
                      ticksuffix: "%",
                      range: [-100, 100],
                      zeroline: true,
                      zerolinecolor: "#64748b",
                      zerolinewidth: 2,
                    },
                    yaxis: {
                      title: { text: "Package", standoff: 18 },
                      automargin: true,
                      autorange: "reversed",
                    },
                    margin: { t: 8, r: 26, b: 64, l: 160 },
                  }}
                  config={chartConfig}
                  className="h-full w-full"
                  onClick={(event) => {
                    const point = event.points?.[0];
                    const testDirectory = point?.customdata?.[4];
                    if (point?.y && testDirectory) {
                      onOpenCode?.("package", point.y, testDirectory);
                    }
                  }}
                  useResizeHandler
              />
            </div>
        ) : (
            <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
              No test packages available. If tests exist, their declared package may not match the production package they test.
            </p>
        )}
        <ChartNote>
            Top {MAX_VISIBLE_PACKAGES} packages by worst relative production/test balance are shown.
            If test classes use a different package from the production classes they test, they may not be comparable here.
            The dotted line shows the global average across all projects imported in Javalytics.
        </ChartNote>
      </ChartPanel>
  );
}
