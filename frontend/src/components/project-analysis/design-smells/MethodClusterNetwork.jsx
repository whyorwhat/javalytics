import {ChartNote, ChartPanel, Plot, chartConfig, classKey, compactLayout, openCodeFromPlot } from "../analysisShared.jsx";
import {useState} from "react";

function classClusterOptions(classes, clusters) {
  const clusteredClassNames = new Set(clusters.map((cluster) => cluster.class_name));

  return classes
      .filter((item) => item.is_god_class && (
          clusteredClassNames.has(classKey(item)) ||
          clusteredClassNames.has(item.name)
      ))
      .sort((a, b) => a.name.localeCompare(b.name));
}

function clustersForClass(selectedClass, clusters) {
  if (!selectedClass) {
    return [];
  }

  const fullName = classKey(selectedClass);

  return clusters.filter(
      (cluster) =>
          cluster.class_name === fullName ||
          cluster.class_name === selectedClass.name,
  );
}

function methodNetworkData(classClusters) {
  const methodNodes = [];
  const centerNodes = [];
  const edgeX = [];
  const edgeY = [];

  const clusterCount = Math.max(classClusters.length, 1);

  classClusters.forEach((cluster, clusterIndex) => {
    const methods = cluster.method_names ?? [];
    const clusterAngle = (clusterIndex / clusterCount) * Math.PI * 2;
    const centerX = Math.cos(clusterAngle) * 2.2;
    const centerY = Math.sin(clusterAngle) * 2.2;
    const radius = 0.35 + Math.min(0.45, methods.length * 0.04);
    const clusterId = String(cluster.cluster_id);
    const colorValue = clusterIndex;

    centerNodes.push({
      clusterId,
      colorValue,
      x: centerX,
      y: centerY,
    });

    methods.forEach((methodName, methodIndex) => {
      const angle = (methodIndex / methods.length) * Math.PI * 2;

      methodNodes.push({
        methodName,
        clusterId,
        colorValue,
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius,
      });
    });
  });

  classClusters.forEach((cluster) => {
    const clusterId = String(cluster.cluster_id);
    const centerNode = centerNodes.find(
        (node) => node.clusterId === clusterId,
    );
    const clusterMethodNodes = methodNodes.filter(
        (node) => node.clusterId === String(cluster.cluster_id),
    );

    clusterMethodNodes.forEach((node) => {
      if (centerNode) {
        edgeX.push(centerNode.x, node.x, null);
        edgeY.push(centerNode.y, node.y, null);
      }
    });
  });

  return { methodNodes, centerNodes, edgeX, edgeY };
}


export default function MethodClusterNetwork({ classes, clusters, onOpenCode }) {
  const options = classClusterOptions(classes, clusters);
  const [selectedClassName, setSelectedClassName] = useState(options[0]?.name ?? "");

  const selectedClass =
      options.find((item) => item.name === selectedClassName) ?? options[0];

  const selectedClusters = clustersForClass(selectedClass, clusters);
  const { methodNodes, centerNodes, edgeX, edgeY } = methodNetworkData(selectedClusters);
  const hasNetworkNodes = methodNodes.length || centerNodes.length;

  return (
      <ChartPanel
          title="Extract class candidates"
          description="
            Select a god class to inspect method groups detected from shared field access and method calls.
            This can support god class refactoring by highlighting cohesive groups of methods that may be candidates for extraction into separate classes."
      >
        {options.length ? (
            <select
                className="mb-4 w-full max-w-sm rounded-md border border-slate-300 px-3 py-2 text-sm"
                value={selectedClass?.name ?? ""}
                onChange={(event) => setSelectedClassName(event.target.value)}
            >
              {options.map((item) => (
                  <option key={classKey(item)} value={item.name}>
                    {item.name}
                  </option>
              ))}
            </select>
        ) : (
            <p className="mb-4 rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-500">
              No extract-class candidates were returned for this analysis.
            </p>
        )}

        <div className="h-96">
          {hasNetworkNodes ? (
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
                      mode: methodNodes.length <= 45 ? "markers+text" : "markers",
                      x: methodNodes.map((node) => node.x),
                      y: methodNodes.map((node) => node.y),
                      marker: {
                        size: 14,
                        color: methodNodes.map((node) => node.colorValue),
                        colorscale: [
                          [0, "#2563eb"],
                          [0.25, "#0891b2"],
                          [0.5, "#16a34a"],
                          [0.75, "#f59e0b"],
                          [1, "#db2777"],
                        ],
                        line: { color: "#ffffff", width: 1 },
                        showscale: false,
                      },
                      customdata: methodNodes.map((node) => [
                        selectedClass?.name,
                        node.methodName,
                      ]),
                      hovertemplate:
                          "Method: %{customdata[1]}<extra></extra>",
                    },
                    {
                      type: "scatter",
                      mode: "markers",
                      x: centerNodes.map((node) => node.x),
                      y: centerNodes.map((node) => node.y),
                      marker: {
                        size: 16,
                        color: centerNodes.map((node) => node.colorValue),
                        colorscale: [
                          [0, "#2563eb"],
                          [0.25, "#0891b2"],
                          [0.5, "#16a34a"],
                          [0.75, "#f59e0b"],
                          [1, "#db2777"],
                        ],
                        symbol: "diamond",
                        showscale: false,
                      },
                      customdata: centerNodes.map((node) => [null, node.clusterId]),
                      hovertemplate:
                          "Cluster %{customdata[1]}<extra></extra>",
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
                  onClick={openCodeFromPlot(
                      onOpenCode,
                      "class",
                      (point) => point?.customdata?.[0],
                  )}
                  useResizeHandler
              />
          ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500">
                No method clusters were returned for this class.
              </div>
          )}
        </div>

        <ChartNote>
          Colors represent method clusters inside the selected class.
          Diamonds represent the cluster ID and the relations represent all the methods inside that specific cluster.
        </ChartNote>
      </ChartPanel>
  );
}
