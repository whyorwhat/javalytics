import { Activity, Boxes, ShieldAlert } from "lucide-react";
import {
  ChartNote,
  ChartPanel,
  EmptyPanel,
  Plot,
  StatCard,
  chartConfig,
  classPackage,
  compactLayout,
  formatNumber,
  number,
  packageClassMap,
  smellMatrix,
  smellTypes
} from "./analysisShared.jsx";
import ChangeImpactRankingChart from "../../components/project-analysis/ChangeImpactRankingChart.jsx";
import ClusterRelationNetwork from "../../components/project-analysis/ClusterRelationNetwork.jsx";
import CyclomaticComplexityRankingChart from "../../components/project-analysis/CyclomaticComplexityRankingChart.jsx";
import GodClassSeverityChart from "../../components/project-analysis/GodClassSeverityChart.jsx";

export default function GodClassTab({ analysis, onOpenCode }) {
  const classes = analysis.classes;
  const packages = analysis.packages;
  const classMap = packageClassMap(classes);
  const maxCoupling = Math.max(...classes.map((item) => number(item.coupling)), 1);
  const godClasses = classes.filter((item) => item.is_god_class);
  const packageCounts = packages
    .map((item) => ({
      name: item.name,
      count: classes.filter((classItem) => classPackage(classItem) === item.name && classItem.is_god_class).length,
    }))
    .sort((a, b) => b.count - a.count);
  const matrix = smellMatrix(packages, classMap);
  const worstCohesion = classes.length
    ? Math.max(0, 1 - Math.max(...classes.map((item) => number(item.coupling))) / maxCoupling).toFixed(2)
    : "0.00";
  const worstPackageMetric = packageCounts.find((item) => item.count > 0);
  const worstPackage = worstPackageMetric?.name ?? packages[0]?.name ?? "n/a";
  const worstPackageDetail = worstPackageMetric
    ? `${formatNumber(worstPackageMetric.count)} god classes in this package`
    : "No package contains a god class";

  if (!classes.length) {
    return <EmptyPanel>No god class metrics were returned for this analysis.</EmptyPanel>;
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 grid-cols-3">
        <StatCard icon={ShieldAlert} label="God classes detected" value={formatNumber(godClasses.length)} detail="Classes marked by the ML analysis" tone="rose" />
        <StatCard icon={Activity} label="Worst cohesion" value={worstCohesion} detail="Low value: responsibilities are too scattered" tone="amber" />
        <StatCard icon={Boxes} label="Package with most god classes" value={worstPackage} detail={worstPackageDetail} tone="indigo" valueSize="compact" />
      </div>

      <GodClassSeverityChart classes={classes} onOpenCode={onOpenCode} />

      <ChangeImpactRankingChart classes={classes} onOpenCode={onOpenCode} />

      <CyclomaticComplexityRankingChart classes={classes} onOpenCode={onOpenCode} />

      <ClusterRelationNetwork classes={classes} clusters={analysis.clusters} onOpenCode={onOpenCode} />

      <ChartPanel title="Package × smell heatmap">
        <div className="h-80">
          <Plot
            data={[
              {
                type: "heatmap",
                x: smellTypes,
                y: packages.map((item) => item.name),
                z: matrix,
                colorscale: [
                  [0, "#ede9fe"],
                  [0.45, "#8b5cf6"],
                  [1, "#312e81"],
                ],
                colorbar: { title: { text: "Detected<br>smells" } },
                hovertemplate: "%{y}<br>%{x}: %{z}<extra></extra>",
              },
            ]}
            layout={{
              ...compactLayout,
              xaxis: { automargin: true },
              yaxis: { automargin: true },
            }}
            config={chartConfig}
            className="h-full w-full"
            useResizeHandler
          />
        </div>
        <ChartNote>
          Each cell shows how many times a smell type was detected in a package. Darker color means more detections.
        </ChartNote>
      </ChartPanel>
    </div>
  );
}
