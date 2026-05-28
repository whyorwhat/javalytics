import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  classKey,
  classPackage,
  compactLayout,
  openCodeFromPlot,
} from "../analysisShared.jsx";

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
      };
    })
    .filter((item) => item.impact_count > 0)
    .sort((a, b) => b.impact_count - a.impact_count)
    .slice(0, 20);
}

function targetLine(target) {
  if (target == null || target <= 0) {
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

export default function ChangeImpactRankingChart({ classes, targets = {}, onOpenCode }) {
  const impactRanking = buildClassImpactRanking(classes);
  const yValues = impactRanking.map((_, index) => index);

  return (
    <ChartPanel
        title="Change impact ranking"
        description="Pay close attention to classes used by many other classes: changing one of them can force changes across a large part of the project."
    >
      <div className="h-96">
        {impactRanking.length ? (
          <Plot
            data={[
              {
                type: "bar",
                name: "",
                orientation: "h",
                x: impactRanking.map((item) => item.impact_count),
                y: yValues,
                marker: {
                  color: impactRanking.map((item) => item.impact_count),
                  colorscale: IMPACT_PALETTE,
                  cmin: 0,
                  cmax: Math.max(...impactRanking.map((item) => item.impact_count), 1),
                  line: { color: "#ffffff", width: 1 },
                },
                customdata: impactRanking.map((item) => [
                  item.name,
                  classPackage(item),
                  item.impact_count,
                  classKey(item),
                ]),
                hovertemplate:
                  "%{customdata[0]}<br>Package: %{customdata[1]}<br>Used by: %{customdata[2]} classes<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              ...targetLine(targets.avg_change_impact),
              xaxis: {
                title: { text: "Affected classes (count)", standoff: 18 },
                automargin: true,
                gridcolor: "#e2e8f0",
                zeroline: false,
              },
              yaxis: {
                title: { text: "Class", standoff: 18 },
                automargin: true,
                autorange: "reversed",
                tickmode: "array",
                tickvals: yValues,
                ticktext: impactRanking.map((item) => (
                  item.is_god_class ? `<span style="color:#be123c">${item.name}</span>` : item.name
                )),
              },
              showlegend: false,
              margin: { t: 8, r: 24, b: 56, l: 180 },
            }}
            config={chartConfig}
            className="h-full w-full"
            onClick={openCodeFromPlot(onOpenCode, "class", (point) => point?.customdata?.[3])}
            useResizeHandler
          />
        ) : (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
            No classes are used by other project classes in this analysis.
          </div>
        )}
      </div>
      <ChartNote>
        Red names mark god classes. The dotted line shows the global average across all projects imported in Javalytics.
      </ChartNote>
    </ChartPanel>
  );
}
