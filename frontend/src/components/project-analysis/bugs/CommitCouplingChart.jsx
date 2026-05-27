import {
  ChartNote,
  ChartPanel,
  EmptyPanel,
  Plot,
  chartConfig,
  compactLayout,
} from "../analysisShared.jsx";

function pairLabel(item) {
  return `${item.source_class} + ${item.target_class}`;
}

export default function CommitCouplingChart({ classCouplings }) {
  const couplings = [...(classCouplings ?? [])]
    .filter((item) => item.coupling > 2)
    .sort((a, b) => b.coupling - a.coupling)
    .slice(0, 15);

  if (!couplings.length) {
    return (
      <ChartPanel
        title="Commit co-change coupling"
        description="This chart highlights class pairs that repeatedly change together, which can reveal hidden coupling or shared responsibilities."
      >
        <EmptyPanel>No class pairs changed together more than twice.</EmptyPanel>
      </ChartPanel>
    );
  }

  return (
    <ChartPanel
      title="Commit co-change coupling"
      description="Read longer bars as stronger co-change coupling: these classes often move together and may need to be reviewed as a group, or they need decoupling."
    >
      <div className="h-96">
        <Plot
          data={[
            {
              type: "bar",
              orientation: "h",
              x: couplings.map((item) => item.coupling),
              y: couplings.map(pairLabel),
              marker: { color: "#34768f" },
              hovertemplate: "%{y}<br>Changed together in %{x} commits<extra></extra>",
            },
          ]}
          layout={{
            ...compactLayout,
            margin: { ...compactLayout.margin, l: 220 },
            xaxis: {
              title: { text: "Shared commits (count)", standoff: 18 },
              automargin: true,
              gridcolor: "#e2e8f0",
            },
            yaxis: {
              title: { text: "Class pair", standoff: 18 },
              automargin: true,
              autorange: "reversed",
            },
          }}
          config={chartConfig}
          className="h-full w-full"
          useResizeHandler
        />
      </div>
      <ChartNote>
        Coupling is counted as the number of Git commits where two classes changed together. Pairs with coupling 2 or lower are hidden.
      </ChartNote>
    </ChartPanel>
  );
}
