import {AlertTriangle, Bug, GitCommitHorizontal} from "lucide-react";
import {EmptyPanel, StatCard, formatNumber, number, percent} from "../analysisShared.jsx";
import BugRiskOverviewChart from "../bugs/BugRiskOverviewChart.jsx";
import ChangeComplexityRiskMap from "../bugs/ChangeComplexityRiskMap.jsx";
import ChangeTrendByPackageChart from "../bugs/ChangeTrendByPackageChart.jsx";
import TopRiskyClassesTable from "../bugs/TopRiskyClassesTable.jsx";

function targetAverage(value, formatter = (item) => Number(item).toFixed(1)) {
  return value == null ? "" : ` Global average: ${formatter(value)}.`;
}

export default function BugAnalysisTab({ analysis, targets = {}, onOpenCode }) {
  // Keep rows without bug probability out of the ML-specific charts.
  const classes = analysis.classes.filter((item) => item.bug_probability != null);
  const packages = analysis.packages;
  const withChurn = classes.map((item) => ({
    ...item,
    churn: number(item.churn ?? item.change_frequency),
  }));
  const riskyClasses = [...withChurn].sort((a, b) => number(b.bug_probability) - number(a.bug_probability));
  const highRisk = classes.filter((item) => number(item.bug_probability) >= 0.65).length;
  const avgRisk = classes.length
    ? classes.reduce((sum, item) => sum + number(item.bug_probability), 0) / classes.length
    : 0;
  const highestChurnClass = [...withChurn].sort((a, b) => b.churn - a.churn)[0];

    if ( !classes.length ) {
        return <EmptyPanel>No bug probability metrics were returned for this analysis.</EmptyPanel>;
    }

    return (
        <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-3">
                <StatCard icon={Bug} label="High-risk classes" value={formatNumber(highRisk)}
                          detail={`Composite risk level high or critical.${targetAverage(targets.high_risk_classes)}`} tone="rose"/>
                <StatCard icon={GitCommitHorizontal} label="Highest churn"
                          value={formatNumber(highestChurnClass?.churn)}
                          detail={`Edits focused on ${highestChurnClass?.name ?? "n/a"}.${targetAverage(targets.highest_churn)}`} tone="amber"/>
                <StatCard icon={AlertTriangle} label="Avg bug probability" value={percent(avgRisk)}
                          detail={`Analysed class average.${targetAverage(targets.avg_bug_probability, percent)}`} tone="indigo"/>
            </div>

            <TopRiskyClassesTable classes={riskyClasses} onOpenCode={onOpenCode}/>

            <BugRiskOverviewChart classes={classes} onOpenCode={onOpenCode}/>

            <ChangeTrendByPackageChart packages={packages}/>

            <ChangeComplexityRiskMap classes={withChurn} packages={packages} onOpenCode={onOpenCode}/>
        </div>
    );
}
