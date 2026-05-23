import {
  ChartNote,
  ChartPanel,
  Plot,
  chartConfig,
  classKey,
  classPackage,
  compactLayout,
  number,
  openCodeFromPlot,
} from "../analysisShared.jsx";

const MAX_VISIBLE_CLUSTERS = 12;
const MAX_VISIBLE_CLASSES = 150;

function classLookup(classes) {
  return classes.reduce((lookup, item) => {
    // Try both forms because cluster rows are not always fully qualified.
    lookup.set(classKey(item), item);
    lookup.set(item.name, item);
    return lookup;
  }, new Map());
}

function clusterGroups(classes, clusters) {
  const lookup = classLookup(classes);
  const seen = new Set();
  const groups = new Map();

  clusters.forEach((cluster) => {
    const classMetric = lookup.get(cluster.class_name);
    if (!classMetric) {
      // Cluster CSVs can mention classes that were filtered out elsewhere.
      return;
    }

    const groupKey = String(cluster.cluster_id);
    const uniqueKey = `${groupKey}:${classKey(classMetric)}`;
    if (seen.has(uniqueKey)) {
      // Avoid drawing the same class twice inside one cluster.
      return;
    }

    seen.add(uniqueKey);
    groups.set(groupKey, [...(groups.get(groupKey) ?? []), classMetric]);
  });

  return [...groups.entries()]
    .map(([clusterId, items]) => ({
      clusterId,
      classes: items.sort((a, b) => a.name.localeCompare(b.name)),
      godClassCount: items.filter((item) => item.is_god_class).length,
      totalMethods: items.reduce((sum, item) => sum + number(item.methods), 0),
    }))
    .filter((group) => group.classes.length > 1)
    .sort((a, b) => b.classes.length - a.classes.length || b.godClassCount - a.godClassCount)
    .slice(0, MAX_VISIBLE_CLUSTERS);
}

function networkData(classes, clusters) {
  const groups = clusterGroups(classes, clusters);
  const totalClasses = groups.reduce((sum, group) => sum + group.classes.length, 0);
  // Big repos get noisy fast, so shrink each group instead of hiding whole clusters.
  const scale = totalClasses > MAX_VISIBLE_CLASSES ? MAX_VISIBLE_CLASSES / totalClasses : 1;
  const visibleGroups = groups.map((group) => ({
    ...group,
    classes: group.classes.slice(0, Math.max(2, Math.floor(group.classes.length * scale))),
  }));
  const clusterCount = Math.max(visibleGroups.length, 1);
  const nodes = [];
  const edgeX = [];
  const edgeY = [];

  visibleGroups.forEach((group, groupIndex) => {
    // Put each cluster on a circle, then put its classes around that point.
    const clusterAngle = (groupIndex / clusterCount) * Math.PI * 2;
    const centerX = Math.cos(clusterAngle) * 2.2;
    const centerY = Math.sin(clusterAngle) * 2.2;
    const radius = 0.42 + Math.min(0.42, group.classes.length * 0.025);

    group.classes.forEach((item, itemIndex) => {
      const angle = (itemIndex / group.classes.length) * Math.PI * 2;
      nodes.push({
        item,
        clusterId: group.clusterId,
        clusterSize: group.classes.length,
        godClassCount: group.godClassCount,
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius,
      });
    });
  });

  visibleGroups.forEach((group) => {
    const groupNodes = nodes.filter((node) => node.clusterId === group.clusterId);
    groupNodes.forEach((node, index) => {
      const nextNode = groupNodes[(index + 1) % groupNodes.length];
      edgeX.push(node.x, nextNode.x, null);
      edgeY.push(node.y, nextNode.y, null);

      if (index > 0) {
        edgeX.push(groupNodes[0].x, node.x, null);
        edgeY.push(groupNodes[0].y, node.y, null);
      }
    });
  });

  return { nodes, edgeX, edgeY };
}

export default function ClusterRelationNetwork({ classes, clusters, onOpenCode }) {
  const { nodes, edgeX, edgeY } = networkData(classes, clusters);

  return (
    <ChartPanel
        title="Cluster relationship map"
        description="Each cluster group classes whose fields/methods are accessed by other methods from other classes. The coupling between classes should be considered as a fragile point: one class changed in the cluster can require checking the rest of the cluster."
    >
      <div className="h-96">
        {nodes.length ? (
          <Plot
            data={[
              {
                type: "scatter",
                mode: "lines",
                x: edgeX,
                y: edgeY,
                line: { color: "rgba(100, 116, 139, 0.28)", width: 1 },
                hoverinfo: "skip",
              },
              {
                type: "scatter",
                mode: nodes.length <= 45 ? "markers+text" : "markers",
                x: nodes.map((node) => node.x),
                y: nodes.map((node) => node.y),
                text: nodes.map((node) => node.item.name),
                textposition: "top center",
                textfont: { size: 10, color: "#475569" },
                marker: {
                  size: nodes.map((node) => 13 + Math.min(10, number(node.item.methods))),
                  color: nodes.map((node) => Number(node.clusterId)),
                  colorscale: [
                    [0, "#2563eb"],
                    [0.25, "#0891b2"],
                    [0.5, "#16a34a"],
                    [0.75, "#f59e0b"],
                    [1, "#db2777"],
                  ],
                  line: {
                    color: nodes.map((node) => (node.item.is_god_class ? "#be123c" : "#ffffff")),
                    width: nodes.map((node) => (node.item.is_god_class ? 2 : 1)),
                  },
                  showscale: false,
                },
                customdata: nodes.map((node) => [
                  node.item.name,
                  classPackage(node.item),
                ]),
                hovertemplate:
                  "%{customdata[0]}<br>Package: %{customdata[1]}<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              xaxis: { visible: false },
              yaxis: { visible: false, scaleanchor: "x", scaleratio: 1 },
              showlegend: false,
              margin: { t: 8, r: 8, b: 8, l: 8 },
            }}
            config={chartConfig}
            className="h-full w-full"
            onClick={openCodeFromPlot(onOpenCode, "class", (point) => point?.customdata?.[0])}
            useResizeHandler
          />
        ) : (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
            No clusters were returned for this analysis.
          </div>
        )}
      </div>
      <ChartNote>
        Red borders mark god classes.
      </ChartNote>
    </ChartPanel>
  );
}
