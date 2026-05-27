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

const MAX_VISIBLE_PACKAGES = 12;

export default function AverageClassSizeChart({ classes, packages, onOpenCode }) {
  const packageSize = packages
    .map((item) => {
      const packageClasses = classes.filter((classItem) => classPackage(classItem) === item.name);
      const largestClass = [...packageClasses].sort((a, b) => number(b.loc) - number(a.loc))[0];
      const classCount = number(item.class_count);

      return {
        name: item.name,
        avgLoc: classCount ? Math.round(number(item.total_loc) / classCount) : 0,
        classCount,
        largestClass: largestClass?.name ?? "n/a",
        largestLoc: number(largestClass?.loc),
      };
    })
    .sort((a, b) => b.avgLoc - a.avgLoc)
    .slice(0, MAX_VISIBLE_PACKAGES)
    .sort((a, b) => a.avgLoc - b.avgLoc);

  return (
    <ChartPanel
      title="Average class size by package"
      description="Use this to find packages where classes may be too large and worth splitting or reviewing."
    >
      <div className="h-80">
        <Plot
          data={[
            {
              type: "bar",
              orientation: "h",
              x: packageSize.map((item) => item.avgLoc),
              y: packageSize.map((item) => item.name),
              marker: {
                color: packageSize.map((item) => item.avgLoc),
                colorscale: [
                  [0, "#d1fae5"],
                  [0.55, "#fbbf24"],
                  [1, "#dc2626"],
                ],
              },
              customdata: packageSize.map((item) => [
                item.classCount,
                item.largestClass,
                item.largestLoc,
              ]),
              hovertemplate:
                "%{y}<br>Avg LOC/class: %{x}<br>Classes: %{customdata[0]}<br>Largest class: %{customdata[1]} (%{customdata[2]} LOC)<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            xaxis: {
              title: { text: "Average lines of code per package (class size)", standoff: 18 },
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            yaxis: {
              title: { text: "Package", standoff: 18 },
              automargin: true,
            },
            margin: { t: 8, r: 20, b: 88, l: 180 },
            showlegend: false,
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "package", (point) => point?.y)}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Top {MAX_VISIBLE_PACKAGES} packages by average LOC/class are shown. Higher values indicate packages
        whose classes are larger on average.
      </ChartNote>
    </ChartPanel>
  );
}
