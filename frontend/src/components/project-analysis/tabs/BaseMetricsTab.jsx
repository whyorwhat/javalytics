import { Boxes, Gauge, GitCommitHorizontal, Layers3, Ruler, ShieldCheck } from "lucide-react";
import {
  EmptyPanel,
  StatCard,
  classComplexity,
  formatNumber,
  number,
  packageClassMap,
  packageTestSplit,
  toComplexityScore,
} from "../analysisShared.jsx";
import AverageClassSizeChart from "../base/AverageClassSizeChart.jsx";
import PackageCouplingChart from "../base/PackageCouplingChart.jsx";
import PackageMaintainabilityChart from "../base/PackageMaintainabilityChart.jsx";
import ProductionTestCodeChart from "../base/ProductionTestCodeChart.jsx";
import ProjectStructureTreemap from "../base/ProjectStructureTreemap.jsx";
import PackageSmellHeatmap from "../design-smells/PackageSmellHeatmap.jsx";

function packageTestAvailabilityLevel(balance) {
  const percentBalance = balance * 100;

  if (percentBalance <= -80) {
    return {
      label: "No tests",
      detail: "Packages are almost entirely production code.",
      tone: "rose",
    };
  }

  if (percentBalance <= -50) {
    return {
      label: "Thin test support",
      detail: "Production code strongly outweighs test code.",
      tone: "rose",
    };
  }

  if (percentBalance <= -20) {
    return {
      label: "Needs review",
      detail: "Test presence is visible but still below production code.",
      tone: "amber",
    };
  }

  if (percentBalance < 40) {
    return {
      label: "Balanced",
      detail: "Package test availability is in a healthy range.",
      tone: "emerald",
    };
  }

  return {
    label: "Strong coverage",
    detail: "Packages generally have substantial test code.",
    tone: "emerald",
  };
}

function targetDetail(label, value) {
  return value ? `${label} Global average: ${formatNumber(Math.round(value))}.` : label;
}

export default function BaseMetricsTab({ analysis, targets = {}, onOpenCode }) {
  const classes = analysis.classes;
  const packages = analysis.packages;
  // Some analysis results have summary totals, others only have per-class rows.
  const totalLoc = analysis.summary.total_loc || classes.reduce((sum, item) => sum + number(item.loc), 0);
  const totalMethods = classes.reduce((sum, item) => sum + number(item.methods), 0);
  const avgComplexity = classes.length
    ? classes.reduce((sum, item) => sum + classComplexity(item), 0) / classes.length
    : 0;
  const avgComplexityScore = toComplexityScore(avgComplexity);
  const packageTestBalances = packageTestSplit(packages, packageClassMap(classes))
    .map((item) => {
      const total = item.production + item.test;
      return total ? (item.test - item.production) / total : null;
    })
    .filter((item) => item != null);
  const avgPackageTestBalance = packageTestBalances.length
    ? packageTestBalances.reduce((sum, item) => sum + item, 0) / packageTestBalances.length
    : 0;
  const testAvailabilityValue = `${Math.round(avgPackageTestBalance * 100)}%`;
  const testAvailability = packageTestAvailabilityLevel(avgPackageTestBalance);

  if (!classes.length) {
    return <EmptyPanel>No class metrics were returned for this analysis.</EmptyPanel>;
  }

  return (
    <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            <StatCard
                icon={ShieldCheck}
                label="Package test availability"
                value={`${testAvailability.label} (${testAvailabilityValue})`}
                detail={targets.avg_package_test_balance == null
                  ? testAvailability.detail
                  : `${testAvailability.detail} Global average: ${Math.round(targets.avg_package_test_balance * 100)}%.`}
                tone={testAvailability.tone}
                valueSize="compact"
            />
            <StatCard icon={Ruler} label="Lines of code" value={formatNumber(totalLoc)}
                      detail={targetDetail("Total size of Java code analysed.", targets.total_loc)}/>
            <StatCard icon={Boxes} label="Classes" value={formatNumber(classes.length)}
                      detail={targetDetail("Main unit used to calculate smells and risk.", targets.class_count)} tone="indigo"/>
            <StatCard icon={Layers3} label="Packages" value={formatNumber(packages.length)}
                      detail={targetDetail("Modular structure of the project.", targets.package_count)}/>
            <StatCard icon={GitCommitHorizontal} label="Methods" value={formatNumber(totalMethods)}
                      detail={targetDetail("Base for structural metrics.", targets.method_count)} tone="amber"/>
            <StatCard
                icon={Gauge}
                label="Complexity score"
                value={`${avgComplexityScore} / 10`}
                detail={targets.avg_complexity
                  ? `Average cyclomatic complexity score of the project. Global average: ${targets.avg_complexity.toFixed(1)}.`
                  : "Average cyclomatic complexity score of the project."}
                tone="rose"
            />
        </div>

        <ProjectStructureTreemap classes={classes} packages={packages} summary={analysis.summary} onOpenCode={onOpenCode} />

        <PackageSmellHeatmap classes={classes} packages={packages}/>

        <ProductionTestCodeChart classes={classes} packages={packages} targets={targets} onOpenCode={onOpenCode} />

        <AverageClassSizeChart classes={classes} packages={packages} targets={targets} onOpenCode={onOpenCode} />

        <PackageCouplingChart classes={classes} packages={packages} targets={targets} onOpenCode={onOpenCode} />

        <PackageMaintainabilityChart classes={classes} packages={packages} targets={targets} onOpenCode={onOpenCode} />
    </div>
  );
}
