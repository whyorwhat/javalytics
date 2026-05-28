import {Boxes, ShieldAlert} from "lucide-react";
import {EmptyPanel, StatCard, classPackage, formatNumber} from "../analysisShared.jsx";
import ChangeImpactRankingChart from "../design-smells/ChangeImpactRankingChart.jsx";
import MethodClusterNetwork from "../design-smells/MethodClusterNetwork.jsx";
import CyclomaticComplexityRankingChart from "../design-smells/CyclomaticComplexityRankingChart.jsx";
import GodClassSeverityChart from "../design-smells/GodClassSeverityChart.jsx";
import PackageSmellHeatmap from "../design-smells/PackageSmellHeatmap.jsx";

function targetAverage(value, suffix = "") {
    return value == null ? "" : ` Global average: ${Number(value).toFixed(1)}${suffix}.`;
}

export default function DesignSmellsTab({analysis, targets = {}, onOpenCode}){
    const classes = analysis.classes;
    const packages = analysis.packages;
    const godClasses = classes.filter((item) => item.is_god_class);
    const packageCounts = packages
        .map((item) => ({
            name: item.name,
            count: classes.filter((classItem) => classPackage(classItem) === item.name && classItem.is_god_class).length,
        }))
        .sort((a, b) => b.count - a.count);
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
            <div className="grid gap-4 md:grid-cols-2">
                <StatCard icon={ShieldAlert} label="God classes detected" value={formatNumber(godClasses.length)}
                          detail={`Classes marked by the ML analysis.${targetAverage(targets.god_classes_detected)}`} tone="rose"/>
                <StatCard icon={Boxes} label="Package with most god classes" value={worstPackage}
                          detail={worstPackageDetail} tone="indigo" valueSize="compact"/>
            </div>

            <PackageSmellHeatmap classes={classes} packages={packages}/>

            <GodClassSeverityChart classes={classes} targets={targets} onOpenCode={onOpenCode}/>

            <MethodClusterNetwork classes={classes} clusters={analysis.clusters} onOpenCode={onOpenCode}/>

            <ChangeImpactRankingChart classes={classes} targets={targets} onOpenCode={onOpenCode}/>

            <CyclomaticComplexityRankingChart classes={classes} onOpenCode={onOpenCode}/>
        </div>
    );
}
