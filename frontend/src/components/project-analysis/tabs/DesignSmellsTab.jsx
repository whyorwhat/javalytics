import {Activity, Boxes, ShieldAlert} from "lucide-react";
import {EmptyPanel, StatCard, classPackage, formatNumber, number} from "../analysisShared.jsx";
import ChangeImpactRankingChart from "../design-smells/ChangeImpactRankingChart.jsx";
import MethodClusterNetwork from "../design-smells/MethodClusterNetwork.jsx";
import CyclomaticComplexityRankingChart from "../design-smells/CyclomaticComplexityRankingChart.jsx";
import GodClassSeverityChart from "../design-smells/GodClassSeverityChart.jsx";
import PackageSmellHeatmap from "../design-smells/PackageSmellHeatmap.jsx";

export default function DesignSmellsTab({analysis, onOpenCode}){
    const classes = analysis.classes;
    const packages = analysis.packages;
    // Avoid division by zero when the dataset has no coupling values.
    const maxCoupling = Math.max(...classes.map((item) => number(item.coupling)), 1);
    const godClasses = classes.filter((item) => item.is_god_class);
    const packageCounts = packages
        .map((item) => ({
            name: item.name,
            count: classes.filter((classItem) => classPackage(classItem) === item.name && classItem.is_god_class).length,
        }))
        .sort((a, b) => b.count - a.count);
    const worstCohesion = classes.length
        ? Math.max(0, 1 - Math.max(...classes.map((item) => number(item.coupling))) / maxCoupling).toFixed(2)
        : "0.00";
    const worstPackageMetric = packageCounts.find((item) => item.count > 0);
    const worstPackage = worstPackageMetric?.name ?? packages[0]?.name ?? "n/a";
    const worstPackageDetail = worstPackageMetric
        ? `${formatNumber(worstPackageMetric.count)} god classes in this package`
        : "No package contains a god class";

    if ( !classes.length ) {
        return <EmptyPanel>No design smells were returned for this analysis.</EmptyPanel>;
    }

    return (
        <div className="space-y-5">
            <div className="grid gap-4 grid-cols-3">
                <StatCard icon={ShieldAlert} label="God classes detected" value={formatNumber(godClasses.length)}
                          detail="Classes marked by the ML analysis" tone="rose"/>
                <StatCard icon={Activity} label="Worst cohesion" value={worstCohesion}
                          detail="Low value: responsibilities are too scattered" tone="amber"/>
                <StatCard icon={Boxes} label="Package with most god classes" value={worstPackage}
                          detail={worstPackageDetail} tone="indigo" valueSize="compact"/>
            </div>

            <GodClassSeverityChart classes={classes} onOpenCode={onOpenCode}/>

            <MethodClusterNetwork classes={classes} clusters={analysis.clusters} onOpenCode={onOpenCode}/>

            <ChangeImpactRankingChart classes={classes} onOpenCode={onOpenCode}/>

            <CyclomaticComplexityRankingChart classes={classes} onOpenCode={onOpenCode}/>

            <PackageSmellHeatmap classes={classes} packages={packages}/>
        </div>
    );
}
