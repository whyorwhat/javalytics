import { Boxes, Gauge, GitCommitHorizontal, Layers3, Ruler } from "lucide-react";
import { EmptyPanel, StatCard, classComplexity, formatNumber, number, toComplexityScore } from "../analysisShared.jsx";
import AverageClassSizeChart from "../base/AverageClassSizeChart.jsx";
import PackageCouplingChart from "../base/PackageCouplingChart.jsx";
import PackageMaintainabilityChart from "../base/PackageMaintainabilityChart.jsx";
import ProductionTestCodeChart from "../base/ProductionTestCodeChart.jsx";
import ProjectStructureTreemap from "../base/ProjectStructureTreemap.jsx";

export default function BaseMetricsTab({ analysis, onOpenCode }) {
  const classes = analysis.classes;
  const packages = analysis.packages;
  // Some analysis results have summary totals, others only have per-class rows.
  const totalLoc = analysis.summary.total_loc || classes.reduce((sum, item) => sum + number(item.loc), 0);
  const totalMethods = classes.reduce((sum, item) => sum + number(item.methods), 0);
  const avgComplexity = classes.length
    ? classes.reduce((sum, item) => sum + classComplexity(item), 0) / classes.length
    : 0;
  const avgComplexityScore = toComplexityScore(avgComplexity);

  if (!classes.length) {
    return <EmptyPanel>No class metrics were returned for this analysis.</EmptyPanel>;
  }

  return (
    <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            <StatCard icon={Ruler} label="Lines of code" value={formatNumber(totalLoc)}
                      detail="Total size of Java code analysed"/>
            <StatCard icon={Boxes} label="Classes" value={formatNumber(classes.length)}
                      detail="Main unit used to calculate smells and risk" tone="indigo"/>
            <StatCard icon={Layers3} label="Packages" value={formatNumber(packages.length)}
                      detail="Modular structure of the project"/>
            <StatCard icon={GitCommitHorizontal} label="Methods" value={formatNumber(totalMethods)}
                      detail="Base for structural metrics" tone="amber"/>
            <StatCard
                icon={Gauge}
                label="Avg complexity"
                value={`${avgComplexityScore} / 10`}
                detail="1 = simple, 10 = complex."
                tone="rose"
            />
        </div>

        <ProjectStructureTreemap classes={classes} packages={packages} summary={analysis.summary} onOpenCode={onOpenCode} />

        <ProductionTestCodeChart classes={classes} packages={packages} onOpenCode={onOpenCode} />

        <AverageClassSizeChart classes={classes} packages={packages} onOpenCode={onOpenCode} />

        <PackageCouplingChart classes={classes} packages={packages} onOpenCode={onOpenCode} />

        <PackageMaintainabilityChart classes={classes} packages={packages} onOpenCode={onOpenCode} />
    </div>
  );
}
