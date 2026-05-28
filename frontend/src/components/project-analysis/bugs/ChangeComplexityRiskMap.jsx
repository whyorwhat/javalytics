import {useMemo, useState} from "react";
import {ChartNote, ChartPanel, Plot, chartConfig, classComplexity, classPackage, compactLayout, formatNumber, number, openCodeFromPlot } from "../analysisShared.jsx";

const COMPLEXITY_THRESHOLD = 10;
const HIGH_COMPLEXITY_THRESHOLD = 20;
const VERY_HIGH_COMPLEXITY_THRESHOLD = 40;
const ALL_PACKAGES = "__all_packages__";

function packageOptions(classes, packages) {
  const classesByPackage = classes.reduce((lookup, item) => {
    const packageName = classPackage(item);
    const current = lookup.get(packageName) ?? [];
    current.push(item);
    lookup.set(packageName, current);
    return lookup;
  }, new Map());

  return packages
    .map((item) => {
      const packageClasses = classesByPackage.get(item.name) ?? [];
      const totalComplexity = packageClasses.reduce(
        (sum, classItem) => sum + classComplexity(classItem),
        0,
      );
      const avgComplexity = packageClasses.length
        ? totalComplexity / packageClasses.length
        : number(item.avg_complexity);

      return {
        name: item.name,
        avgComplexity,
        loc: number(item.total_loc),
      };
    })
    .filter((item) => item.name)
    .sort((a, b) => b.avgComplexity - a.avgComplexity);
}

export default function ChangeComplexityRiskMap({ classes, packages = [], onOpenCode }) {
  const rankedPackages = useMemo(
    () => packageOptions(classes, packages),
    [classes, packages],
  );
  const [selectedPackage, setSelectedPackage] = useState(ALL_PACKAGES);
  const filteredClasses = selectedPackage === ALL_PACKAGES
    ? classes
    : classes.filter((item) => classPackage(item) === selectedPackage);

  return (
    <ChartPanel
      title="Changes vs complexity risk map"
      description="Look for classes toward the upper-right: high complexity is dangerous, and frequent changes make that danger more urgent. Many changes with low complexity is usually less concerning."
    >
      {rankedPackages.length ? (
        <select
          className="mb-4 w-full max-w-xl rounded-md border border-slate-300 px-3 py-2 text-sm"
          value={selectedPackage}
          onChange={(event) => setSelectedPackage(event.target.value)}
        >
          <option value={ALL_PACKAGES}>All packages</option>
          {rankedPackages.map((item) => (
            <option key={item.name} value={item.name}>
              {item.name} - complexity {item.avgComplexity.toFixed(1)} - LOC {formatNumber(item.loc)}
            </option>
          ))}
        </select>
      ) : null}

      <div className="h-96">
        <Plot
          data={[
            {
              type: "scatter",
              mode: "markers",
              x: filteredClasses.map((item) => number(item.churn)),
              y: filteredClasses.map((item) => classComplexity(item)),
              text: filteredClasses.map((item) => item.name),
              marker: {
                size: 14,
                color: filteredClasses.map((item) => classComplexity(item)),
                colorscale: [
                  [0, "#16a34a"],
                  [COMPLEXITY_THRESHOLD / VERY_HIGH_COMPLEXITY_THRESHOLD, "#16a34a"],
                  [HIGH_COMPLEXITY_THRESHOLD / VERY_HIGH_COMPLEXITY_THRESHOLD, "#facc15"],
                  [0.75, "#ea580c"],
                  [1, "#7f1d1d"],
                ],
                cmin: 0,
                cmax: VERY_HIGH_COMPLEXITY_THRESHOLD,
                colorbar: { title: { text: "Cyclomatic<br>complexity" } },
                opacity: 0.82,
                line: { color: "#ffffff", width: 1 },
              },
              hovertemplate:
                "%{text}<br>Changes: %{x}<br>Complexity: %{y}<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            xaxis: {
              title: { text: "Changes (commits touching class)", standoff: 18 },
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            yaxis: {
              title: { text: "Cyclomatic complexity (decision paths)", standoff: 18 },
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            margin: { t: 28, r: 20, b: 88, l: 104 },
          }}
          config={chartConfig}
          className="h-full w-full"
          onClick={openCodeFromPlot(onOpenCode, "class", (point) => point?.text)}
          useResizeHandler
        />
      </div>
      <ChartNote>
        Churn counts imported Git commits that changed each class; color shows cyclomatic complexity.
      </ChartNote>
    </ChartPanel>
  );
}
