import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  classKey,
  classPackage,
  compactLayout,
  openCodeFromPlot,
} from "../../pages/project-analysis/analysisShared.jsx";

const IMPACT_PALETTE = [
  [0, "#fef3c7"],
  [0.3, "#fbbf24"],
  [0.6, "#f97316"],
  [0.82, "#dc2626"],
  [1, "#991b1b"],
];

function buildClassImpactRanking(classes) {
  const classByFullName = new Map(classes.map((item) => [classKey(item), item]));
  const outgoing = new Map();
  const incoming = new Map();
  const dependents = new Map();

  classes.forEach((source) => {
    const sourceKey = classKey(source);
    const usedClasses = Array.isArray(source.used_classes) ? source.used_classes : [];

    usedClasses.forEach((targetKey) => {
      if (!classByFullName.has(targetKey) || targetKey === sourceKey) {
        return;
      }

      outgoing.set(sourceKey, (outgoing.get(sourceKey) ?? 0) + 1);
      incoming.set(targetKey, (incoming.get(targetKey) ?? 0) + 1);

      const currentDependents = dependents.get(targetKey) ?? [];
      currentDependents.push(source.name);
      dependents.set(targetKey, currentDependents);
    });
  });

  return classes
    .map((item) => {
      const key = classKey(item);
      return {
        ...item,
        impact_count: incoming.get(key) ?? 0,
        uses_count: outgoing.get(key) ?? 0,
        dependent_classes: [...(dependents.get(key) ?? [])].sort(),
      };
    })
    .filter((item) => item.impact_count > 0)
    .sort((a, b) => b.impact_count - a.impact_count)
    .slice(0, 20);
}

function dependentLabel(dependentClasses) {
  if (dependentClasses.length > 10) {
    return `${dependentClasses.slice(0, 10).join(", ")} +${dependentClasses.length - 10} more`;
  }

  return dependentClasses.join(", ");
}

export default function ChangeImpactRankingChart({ classes, onOpenCode }) {
  const impactRanking = buildClassImpactRanking(classes);

  return (
    <ChartPanel title="Change impact ranking">
      <div className="h-96">
        {impactRanking.length ? (
          <Plot
            data={[
              {
                type: "bar",
                name: "",
                orientation: "h",
                x: impactRanking.map((item) => item.impact_count),
                y: impactRanking.map((item) => item.name),
                marker: {
                  color: impactRanking.map((item) => item.impact_count),
                  colorscale: IMPACT_PALETTE,
                  cmin: 0,
                  cmax: Math.max(...impactRanking.map((item) => item.impact_count), 1),
                  line: { color: "#ffffff", width: 1 },
                },
                customdata: impactRanking.map((item) => [
                  classPackage(item),
                  item.uses_count,
                  item.impact_count,
                  dependentLabel(item.dependent_classes),
                ]),
                hovertemplate:
                  "%{y}<br>Package: %{customdata[0]}<br>Used by: %{customdata[2]} classes<br>Uses: %{customdata[1]} classes<br>Dependents: %{customdata[3]}<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              xaxis: {
                title: "Classes affected if this class changes",
                showticklabels: false,
                gridcolor: "#e2e8f0",
                zeroline: false,
              },
              yaxis: {
                automargin: true,
                autorange: "reversed",
                tickmode: "array",
                tickvals: impactRanking.map((item) => item.name),
                ticktext: impactRanking.map((item) => (
                  item.is_god_class ? `<span style="color:#be123c">${item.name}</span>` : item.name
                )),
              },
              showlegend: false,
              margin: { t: 8, r: 24, b: 56, l: 180 },
            }}
            config={chartConfig}
            className="h-full w-full"
            onClick={openCodeFromPlot(onOpenCode, "class", (point) => point?.y)}
            useResizeHandler
          />
        ) : (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
            No classes are used by other project classes in this analysis.
          </div>
        )}
      </div>
      <ChartNote>
        Pay close attention to classes used by many other classes: changing one of them can force changes across a large part of the project.
        Red names mark god classes.
      </ChartNote>
    </ChartPanel>
  );
}
