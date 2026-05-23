import {AlertTriangle, Bug, GitCommitHorizontal} from "lucide-react";
import {EmptyPanel, StatCard, formatNumber, number, percent} from "../analysisShared.jsx";
import BugRiskOverviewChart from "../bugs/BugRiskOverviewChart.jsx";
import ClassCommitHistoryChart from "../bugs/ClassCommitHistoryChart.jsx";
import CommitCouplingChart from "../bugs/CommitCouplingChart.jsx";
import ChurnComplexityRiskMap from "../bugs/ChurnComplexityRiskMap.jsx";
import ChurnTrendByPackageChart from "../bugs/ChurnTrendByPackageChart.jsx";
import TopRiskyClassesTable from "../bugs/TopRiskyClassesTable.jsx";

export default function BugAnalysisTab({analysis, commitHistory, onOpenCode}){
    const classes = analysis.classes.filter((item) => item.bug_probability != null);
    const packages = analysis.packages;
    const withChurn = classes.map((item) => ({
        ...item,
        churn: number(item.churn ?? item.change_frequency),
    }));
    const riskyClasses = [...withChurn].sort((a, b) => (
        number(b.risk_score) - number(a.risk_score) ||
        number(b.bug_probability) - number(a.bug_probability)
    ));
    const highRisk = classes.filter((item) => ["high", "critical"].includes(String(item.risk_level).toLowerCase())).length;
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
                          detail="Composite risk level high or critical" tone="rose"/>
                <StatCard icon={GitCommitHorizontal} label="Highest churn"
                          value={formatNumber(highestChurnClass?.churn)}
                          detail={`Edits focused on ${highestChurnClass?.name ?? "n/a"}`} tone="amber"/>
                <StatCard icon={AlertTriangle} label="Avg bug probability" value={percent(avgRisk)}
                          detail="Analysed class average" tone="indigo"/>
            </div>

            <TopRiskyClassesTable classes={riskyClasses} onOpenCode={onOpenCode}/>

            <BugRiskOverviewChart classes={classes} onOpenCode={onOpenCode}/>

            <ChurnComplexityRiskMap classes={withChurn} onOpenCode={onOpenCode}/>

            <ChurnTrendByPackageChart packages={packages}/>

            <ClassCommitHistoryChart classes={withChurn} commitHistory={commitHistory}/>

            <CommitCouplingChart classCouplings={analysis.class_couplings}/>
        </div>
    );
}
