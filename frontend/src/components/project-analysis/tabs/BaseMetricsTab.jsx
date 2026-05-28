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

function packageTestAvailabilityLevel(balance) {
  const percentBalance = balance * 100;

  if (percentBalance <= -80) {
    return {
      label: "No test signal",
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
                detail={testAvailability.detail}
                tone={testAvailability.tone}
                valueSize="compact"
            />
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
