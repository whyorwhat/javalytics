import {
  ChartPanel,
  RiskBadge,
  classComplexity,
  classKey,
  classPackage,
  percent,
} from "../analysisShared.jsx";

export default function TopRiskyClassesTable({ classes, onOpenCode }) {
  return (
    <ChartPanel title="Top risky classes">
      <div className="overflow-x-auto rounded-md border border-slate-200">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Package</th>
              <th className="px-4 py-3">Complexity</th>
              <th className="px-4 py-3">Bug probability</th>
              <th className="px-4 py-3">Risk</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {classes.slice(0, 8).map((item) => (
              <tr
                className="cursor-pointer hover:bg-slate-50"
                key={classKey(item)}
                // The table doubles as navigation into the source code. This is
                // easy to miss because it deliberately looks like a normal table.
                onClick={() => onOpenCode?.("class", item.name)}
              >
                <td className="px-4 py-3 font-medium text-slate-950">{item.name}</td>
                <td className="px-4 py-3 text-slate-600">{classPackage(item)}</td>
                <td className="px-4 py-3 text-slate-600">{classComplexity(item)}</td>
                <td className="px-4 py-3 text-slate-600">{percent(item.bug_probability)}</td>
                <td className="px-4 py-3"><RiskBadge value={item.bug_probability} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ChartPanel>
  );
}
