import {
  ChartPanel,
  RiskLevelBadge,
  classComplexity,
  classKey,
  classPackage,
  number,
  percent,
} from "../analysisShared.jsx";

const riskLevelRank = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

function riskSortValue(level) {
  return riskLevelRank[String(level ?? "low").toLowerCase()] ?? 0;
}

function compareByRisk(a, b) {
  return (
    riskSortValue(b.risk_level) - riskSortValue(a.risk_level) ||
    number(b.risk_score) - number(a.risk_score) ||
    number(b.bug_probability) - number(a.bug_probability) ||
    classKey(a).localeCompare(classKey(b))
  );
}

function limitLowRiskClasses(classes) {
  let lowRiskCount = 0;

  return classes.filter((item) => {
    if (String(item.risk_level ?? "low").toLowerCase() !== "low") {
      return true;
    }

    lowRiskCount += 1;
    return lowRiskCount <= 20;
  });
}

function formatMetric(value, fractionDigits = 1) {
  return number(value).toLocaleString(undefined, {
    maximumFractionDigits: fractionDigits,
  });
}

export default function TopRiskyClassesTable({ classes, onOpenCode }) {
  const sortedClasses = limitLowRiskClasses([...(classes ?? [])].sort(compareByRisk));

  return (
    <ChartPanel
      title="Top risky classes"
      description="Start here when deciding what to inspect first. Classes are ordered by risk level, then risk score, then bug probability."
    >
      <div className="max-h-[32rem] overflow-auto rounded-md border border-slate-200">
        <table className="min-w-[54rem] w-full table-fixed text-left text-sm">
          <colgroup>
            <col className="w-[30%]" />
            <col className="w-[12%]" />
            <col className="w-[11%]" />
            <col className="w-[12%]" />
            <col className="w-[10%]" />
            <col className="w-[8%]" />
            <col className="w-[11%]" />
            <col className="w-[8%]" />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-slate-100 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Class</th>
              <th className="px-3 py-2">Risk</th>
              <th className="px-3 py-2">Score</th>
              <th className="px-3 py-2">Bug prob.</th>
              <th className="px-3 py-2">Complex.</th>
              <th className="px-3 py-2">LOC</th>
              <th className="px-3 py-2">Co-change</th>
              <th className="px-3 py-2">Changes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {sortedClasses.map((item) => (
              <tr
                className="cursor-pointer hover:bg-slate-50"
                key={classKey(item)}
                // The table doubles as navigation into the source code. This is
                // easy to miss because it deliberately looks like a normal table.
                onClick={() => onOpenCode?.("class", item.name)}
              >
                <td className="px-3 py-2">
                  <p className="truncate font-medium text-slate-950" title={item.name}>{item.name}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500" title={classPackage(item)}>
                    {classPackage(item)}
                  </p>
                </td>
                <td className="truncate px-3 py-2"><RiskLevelBadge level={item.risk_level} /></td>
                <td className="truncate px-3 py-2 text-slate-600">{formatMetric(item.risk_score)}</td>
                <td className="truncate px-3 py-2 text-slate-600">{percent(item.bug_probability)}</td>
                <td className="truncate px-3 py-2 text-slate-600">{formatMetric(classComplexity(item))}</td>
                <td className="truncate px-3 py-2 text-slate-600">{formatMetric(item.loc, 0)}</td>
                <td className="truncate px-3 py-2 text-slate-600">{formatMetric(item.co_change_coupling, 0)}</td>
                <td className="truncate px-3 py-2 text-slate-600">{formatMetric(item.churn, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartPanel>
  );
}
