const metricSections = [
  {
    title: "Bug probability",
    calculation: "Each class receives a probability risk from a bug prediction model.",
    relationship: "The class may include bugs with a certain confidence level. This class may compromise the stability of the system.",
    bins: [
      ["0-40%", "Stable class."],
      ["40-75%", "Test the class since it may contain bugs."],
      ["75-100%", "Urgently investigate and fix bugs."],
    ],
  },
  {
    title: "Lines Of Code",
    calculation: "Count of non-empty lines.",
    relationship: "Larger classes are harder to inspect and often indicate too many responsibilities.",
    bins: [
      ["0-150", "Optimal class size."],
      ["150-400", "Moderate size. Avoid unnecessary growth."],
      ["400-800", "Large class. Consider responsibility decomposition."],
      ["> 800", "Very large class and possible god-class candidate."],
    ],
  },
  {
    title: "Methods",
    calculation: "Number of method and constructor declarations found in the class.",
    relationship: "High method count can point to broad responsibilities.",
    bins: [
      ["0-10", "Small method count."],
      ["10-20", "Healthy range. Check cohesion periodically."],
      ["20-45", "High method count. Consider splitting responsibilities."],
      ["> 45", "Very high method count. Redesign may be needed."],
    ],
  },
  {
    title: "Cyclomatic Complexity",
    calculation: "Starts at 1, then adds conditions, loops, exceptions, and boolean decision operators found in the class.",
    relationship: "High complexity is risky even with low churn; when churn is also high, the class becomes more fragile.",
    bins: [
      ["0-10", "Good complexity level."],
      ["10-20", "Acceptable, but worth monitoring."],
      ["20-40", "High complexity. Simplify control flow."],
      ["> 40", "Very high complexity and likely bug-prone."],
    ],
  },
  {
    title: "Churn",
    calculation: "Number of Git commits where the class appears among the changed Java files.",
    relationship: "High churn with low complexity is usually acceptable. High churn with high complexity deserves attention.",
    bins: [
      ["Low churn", "No strong instability signal."],
      [">= median", "Watch recurring edits and add focused tests."],
      [">= P75", "Frequently changed class. Prioritize review when risk is also high."],
      [">= P90", "Very volatile class. Inspect recent changes carefully."],
    ],
  },
  {
    title: "Co-change coupling",
    calculation: "For every commit, each pair of changed classes is counted once. The coupling value is the number of commits where the pair changed together.",
    relationship: "Classes that repeatedly change together may have hidden coupling or shared responsibilities.",
    bins: [
      ["0-2", "Creation of class or small refinements."],
      ["2-6", "Normal changes for major changes."],
      ["> 6", "Too many shared responsibilities."],
    ],
  },
  {
    title: "Class risk level",
    calculation: "Composite score from bug probability, cyclomatic complexity, lines of code, and churn percentile. Bug probability contributes up to 60 points, cyclomatic complexity up to 25, lines of code up to 10, and churn up to 5",
    relationship: "This gives a high-level prioritization of classes that combine multiple risk signals.",
    bins: [
      ["0-24", "Low risk."],
      ["25-49", "Medium risk. Review when changing this class."],
      ["50-74", "High risk. Prioritize testing and refactoring."],
      ["75-100", "Critical risk. Investigate before adding new behavior."],
    ],
  },
];

const relationshipSections = [
  {
    title: "Complexity + Bug probability",
    detail: "High complexity with high bug probability means the class should be reviewed for simpler control flow and stronger tests.",
  },
  {
    title: "Churn + Bug probability",
    detail: "A class with high bug probability and high churn is a high-priority stability candidate.",
  },
  {
    title: "Churn + Complexity",
    detail: "High churn is acceptable when complexity is low. High complexity is risky, and the risk increases as churn grows.",
  },
  {
    title: "Size + Methods + Complexity",
    detail: "Large classes with many methods and high complexity are likely to mix responsibilities and should be considered for decomposition.",
  },
];

function MetricSection({ section }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-950">{section.title}</h2>
      <dl className="mt-4 grid gap-3 text-sm">
        <div>
          <dt className="font-semibold text-slate-700">How it is calculated?</dt>
          <dd className="mt-1 text-slate-600">{section.calculation}</dd>
        </div>
        <div>
          <dt className="font-semibold text-slate-700">How do I interpret this metric?</dt>
          <dd className="mt-1 text-slate-600">{section.relationship}</dd>
        </div>
      </dl>
      <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
        <table className="w-full min-w-96 text-left text-sm">
          <tbody className="divide-y divide-slate-200">
            {section.bins.map(([range, interpretation]) => (
              <tr key={range}>
                <td className="px-4 py-3 font-medium text-slate-950">{range}</td>
                <td className="px-4 py-3 text-slate-600">{interpretation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function MetricsGuideTab() {
  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-950">Metrics Guide</h2>
        <p className="mt-2 max-w-4xl text-sm text-slate-600">
          This tab documents how to interpret the metrics and how they are calculated.
        </p>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        {metricSections.map((section) => (
          <MetricSection key={section.title} section={section} />
        ))}
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-950">Metric relationships</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {relationshipSections.map((section) => (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4" key={section.title}>
              <h3 className="text-sm font-semibold text-slate-950">{section.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{section.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
