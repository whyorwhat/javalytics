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
    relationship: "High complexity is risky even with low commit changes. When number of changes (per class) is also high, the class becomes more fragile.",
    bins: [
      ["0-10", "Good complexity level."],
      ["10-20", "Acceptable, but worth monitoring."],
      ["20-40", "High complexity. Simplify control flow."],
      ["> 40", "Very high complexity and likely bug-prone."],
    ],
  },
  {
    title: "Number of changes",
    calculation: "Number of Git commits where the class appears among the changed Java files.",
    relationship: "High number of changes with low complexity is usually acceptable. High number of changes with high complexity deserves attention.",
    bins: [
      ["Few changes", "No strong instability signal."],
      [">= median", "Watch recurring edits and add focused tests."],
      [">= P75", "Frequently changed class. Prioritize review when risk is also high."],
      [">= P90", "Very volatile class. Inspect recent changes carefully."],
    ],
  },
  {
    title: "Co-change coupling",
    calculation: "For every commit, each pair of changed classes is counted once. The class value is the strongest pair count for that class: the highest number of commits where it changed together with another class.",
    relationship: "Classes that repeatedly change with the same neighbor may have hidden coupling or shared responsibilities. This signal is included in the class risk score.",
    bins: [
      ["0-2", "Creation of class or small refinements."],
      ["2-6", "Normal changes for major changes."],
      ["> 6", "Too many shared responsibilities."],
    ],
  },
  {
    title: "Class risk level",
    calculation: "Composite score from bug probability, cyclomatic complexity, lines of code, co-change coupling, and number-of-changes percentile. Bug probability contributes up to 60 points, cyclomatic complexity up to 25, lines of code up to 10, co-change coupling up to 7.5, and number-of-changes up to 5. The final score is capped at 100.",
    relationship: "This gives a high-level prioritization of classes that combine multiple risk signals.",
    bins: [
      ["0-24", "Low risk."],
      ["25-49", "Medium risk. Review when changing this class."],
      ["50-74", "High risk. Prioritize testing and refactoring."],
      ["75-100", "Critical risk. Investigate before adding new behavior."],
    ],
  },
];

const plotCalculationSections = [
  {
    title: "Complexity score",
    formula: "score = clamp((sum(class complexity) / class count) / 12 x 10, 1, 10)",
    details:
      "The Package inspection stat first averages cyclomatic complexity across all analyzed classes, then scales it to a 1-10 display score.",
  },
  {
    title: "Package avg complexity",
    formula: "package avg complexity = sum(class complexity in package) / package class count",
    details:
      "Package-level charts derive this from the class rows because the backend package model stores package totals, churn, and bug probability, but not average complexity.",
  },
  {
    title: "Package health score",
    formula:
      "health = clamp(100 - complexityPenalty - sizePenalty - couplingPenalty - churnPenalty - bugRiskPenalty, 0, 100)",
    details:
      "Penalties are normalized against the project maximum: avg complexity x25, avg LOC/class x15, package coupling x20, churn x15, and avg bug probability x25.",
  },
  {
    title: "God class severity ranking",
    formula: "god rank = class methods / (average class methods + 6 x method standard deviation)",
    details:
      "Only detected god classes are ranked. Higher values mean the class method count is farther beyond the project-specific threshold.",
  },
  {
    title: "Project bug risk overview",
    formula: "bucket count = number of classes whose bug probability falls in each risk range",
    details:
      "The pie chart groups classes into Low (0-35%), Medium (35-65%), High (65-80%), and Critical (80-100%).",
  },
  {
    title: "Production vs test code",
    formula: "relative balance = (test LOC - production LOC) / (test LOC + production LOC)",
    details:
      "Positive values mean the package has more test LOC; negative values mean it has more production LOC. Test LOC is grouped by declared Java package. Unit tests usually use the same package as the production classes they test; otherwise tests may appear under a different package or not be comparable here.",
  },
  {
    title: "Package test availability",
    formula: "average package balance = avg((test LOC - production LOC) / (test LOC + production LOC))",
    details:
      "This stat averages the production/test balance across packages. Ranges: -100% to -80% = No test signal, -80% to -50% = Thin test support, -50% to -20% = Needs review, -20% to 40% = Balanced, 40% and above = Strong coverage.",
  },
  {
    title: "Average class size",
    formula: "avg LOC/class = package total LOC / package class count",
    details:
      "The plot shows the top packages by average class size, helping identify packages whose classes may be too large.",
  },
  {
    title: "Package coupling",
    formula: "used by packages = count(distinct source packages using classes from target package)",
    details:
      "The calculation uses class-level used_classes references. Multiple references from the same source package count once.",
  },
  {
    title: "Package smell heatmap",
    formula: "cell value = count of classes in package matching the smell category",
    details:
      "God class uses the detected flag. Large class, many methods, and high complexity use the project-wide 75th percentile thresholds.",
  },
  {
    title: "Most frequently changed packages",
    formula: "package change frequency = sum(changes for each class in the package)",
    details:
      "Class-change is the number of commits where that class changed. The package chart shows the packages with more changes.",
  },
  {
    title: "Change impact ranking",
    formula: "impact count = number of project classes that reference this class",
    details:
      "References come from used_classes. Classes are ranked by incoming project-class references, so higher values mean broader change impact.",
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

function PlotCalculationSection({ section }) {
  return (
    <section className="rounded-lg border border-cyan-100 bg-cyan-50/40 p-4">
      <h3 className="text-base font-semibold text-slate-950">{section.title}</h3>
      <p className="mt-3 rounded-md bg-white px-3 py-2 font-mono text-xs text-slate-800">
        {section.formula}
      </p>
      <p className="mt-3 text-sm text-slate-600">{section.details}</p>
    </section>
  );
}

export default function MetricsGuideModal() {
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

      <section className="border-t border-slate-200 pt-5">
        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-xl font-semibold text-slate-950">Plot Metric Calculations</h2>
          <p className="mt-2 max-w-4xl text-sm text-slate-600">
            These formulas describe how selected plot-specific scores are calculated before they are visualized.
          </p>
          <div className="mt-5 grid gap-4 xl:grid-cols-3">
            {plotCalculationSections.map((section) => (
              <PlotCalculationSection key={section.title} section={section} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
