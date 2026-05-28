/* eslint-disable react-refresh/only-export-components */
import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import plotComponentFactory from "react-plotly.js/factory";
import Plotly from "plotly.js/dist/plotly.min.js";

const createPlotlyComponent = plotComponentFactory.default ?? plotComponentFactory;
export const Plot = createPlotlyComponent(Plotly);

export const chartConfig = {
  displayModeBar: false,
  responsive: true,
};

export const compactLayout = {
  autosize: true,
  paper_bgcolor: "rgba(0,0,0,0)",
  plot_bgcolor: "rgba(0,0,0,0)",
  font: { color: "#334155", family: "Inter, system-ui, sans-serif" },
  margin: { t: 28, r: 20, b: 56, l: 58 },
};

const chartPanelOpenState = new Map();

export function openCodeFromPlot(onOpenCode, type, getName, ignoredNames = []) {
  return (event) => {
    const name = getName(event.points?.[0]);
    if (name && !ignoredNames.includes(name)) {
      onOpenCode?.(type, name);
    }
  };
}

const COMPLEXITY_SCORE_MIN = 1;
const COMPLEXITY_SCORE_MAX = 10;
const COMPLEXITY_RAW_CAP = 12;
export const GOD_CLASS_THRESHOLD = 0.65;
const MISSING_PACKAGE_LABEL = "Project total";
export const smellTypes = ["God Class", "Large Class", "Many Methods", "High Complexity"];

export function toComplexityScore(rawComplexity) {
  const scaled = (rawComplexity / COMPLEXITY_RAW_CAP) * COMPLEXITY_SCORE_MAX;
  const capped = Math.min(COMPLEXITY_SCORE_MAX, Math.max(COMPLEXITY_SCORE_MIN, scaled));
  return Math.round(capped * 10) / 10;
}

export function percent(value) {
  if (value == null || Number.isNaN(Number(value))) {
    return "0%";
  }

  return `${Math.round(Number(value) * 100)}%`;
}

export function number(value) {
  if (value == null || value === "") {
    return 0;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(String(value).replace(/[%\s,]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function firstValue(item, keys, fallback = undefined) {
  for (const key of keys) {
    if (item?.[key] != null && item[key] !== "") {
      return item[key];
    }
  }

  return fallback;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeNameSet(items) {
  return new Set(
    asArray(items)
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        return firstValue(item, ["name", "class_name", "class", "id"]);
      })
      .filter(Boolean)
      .map(String),
  );
}

function valueByName(items, nameKeys, valueKeys) {
  return asArray(items).reduce((lookup, item) => {
    const name = firstValue(item, nameKeys);
    const value = firstValue(item, valueKeys);
    if (name != null && value != null) {
      lookup.set(String(name), value);
    }
    return lookup;
  }, new Map());
}

function riskLevelFromScore(score) {
  if (score >= 75) {
    return "critical";
  }
  if (score >= 50) {
    return "high";
  }
  if (score >= 25) {
    return "medium";
  }
  return "low";
}

function normalizeClassMetric(item, bugProbabilityByClass = new Map(), godClassNames = new Set()) {
  const name = String(firstValue(item, ["name", "class_name", "class", "id"], ""));
  const bugProbability = firstValue(item, ["bug_probability", "bugProbability", "probability", "risk_score", "riskScore", "risk"], bugProbabilityByClass.get(name));
  const riskScore = firstValue(item, ["risk_score", "riskScore"]);
  const normalizedRiskScore = riskScore == null ? number(bugProbability) * 35 : number(riskScore);
  const riskLevel = firstValue(item, ["risk_level", "riskLevel"], riskLevelFromScore(normalizedRiskScore));

  return {
    ...item,
    name,
    package: firstValue(item, ["package", "package_name", "packageName", "module"]),
    loc: number(firstValue(item, ["loc", "LOC", "lines_of_code", "linesOfCode", "lines", "total_loc", "totalLoc"], 0)),
    methods: number(firstValue(item, ["methods", "num_methods", "numMethods", "method_count", "methodCount"], 0)),
    attributes: number(firstValue(item, ["attributes", "num_attributes", "numAttributes", "field_count", "fieldCount"], 0)),
    conditions: number(firstValue(item, ["conditions", "num_conditions", "numConditions"], 0)),
    loops: number(firstValue(item, ["loops", "num_loops", "numLoops"], 0)),
    exceptions: number(firstValue(item, ["exceptions", "num_catches", "numCatches", "catches"], 0)),
    imports: number(firstValue(item, ["imports", "imported_dependencies", "importedDependencies", "dependencies"], 0)),
    used_classes: Array.isArray(firstValue(item, ["used_classes", "usedClasses", "used_class_names", "usedClassNames"], []))
      ? firstValue(item, ["used_classes", "usedClasses", "used_class_names", "usedClassNames"], []).map(String)
      : [],
    cyclomatic_complexity: number(firstValue(item, ["cyclomatic_complexity", "cyclomaticComplexity", "complexity", "avg_complexity", "avgComplexity"], 1)),
    coupling: number(firstValue(item, ["coupling", "efferent_coupling", "efferentCoupling", "total_coupling", "totalCoupling"], 0)),
    co_change_coupling: number(firstValue(item, ["co_change_coupling", "coChangeCoupling", "co_change_count", "coChangeCount"], 0)),
    bug_probability: bugProbability == null ? item.bug_probability : number(bugProbability),
    churn: number(firstValue(item, ["churn", "change_frequency", "changeFrequency"], 0)),
    risk_score: normalizedRiskScore,
    risk_level: String(riskLevel),
    cluster_id: firstValue(item, ["cluster_id", "cluster"]),
    is_god_class: Boolean(firstValue(item, ["is_god_class", "god_class"], false) || godClassNames.has(name)),
  };
}

function normalizePackageMetric(item, bugRiskByPackage = new Map()) {
  const rawName = String(firstValue(item, ["name", "package", "package_name", "packageName", "id"], MISSING_PACKAGE_LABEL));
  const name = isUsefulPackageName(rawName) ? rawName : MISSING_PACKAGE_LABEL;
  const bugProbability = firstValue(item, ["avg_bug_probability", "avgBugProbability", "bug_probability", "bugProbability", "probability", "risk_score", "riskScore", "risk"], bugRiskByPackage.get(name));

  return {
    ...item,
    name,
    class_count: number(firstValue(item, ["class_count", "classCount", "classes", "num_classes", "numClasses", "n_classes", "count"], 0)),
    total_loc: number(firstValue(item, ["total_loc", "totalLoc", "loc", "LOC", "lines_of_code", "linesOfCode", "lines"], 0)),
    total_methods: number(firstValue(item, ["total_methods", "totalMethods", "methods", "method_count", "methodCount"], 0)),
    total_complexity: number(firstValue(item, ["total_complexity", "totalComplexity", "complexity"], 0)),
    total_coupling: number(firstValue(item, ["total_coupling", "totalCoupling", "coupling", "efferent_coupling", "efferentCoupling"], 0)),
    total_churn: number(firstValue(item, ["total_churn", "totalChurn", "churn", "change_frequency", "changeFrequency"], 0)),
    avg_complexity: number(firstValue(item, ["avg_complexity", "avgComplexity", "average_complexity", "averageComplexity", "complexity"], 0)),
    avg_bug_probability: bugProbability == null ? item.avg_bug_probability : number(bugProbability),
  };
}

function normalizeClassCoupling(item) {
  return {
    ...item,
    source_class: String(firstValue(item, ["source_class", "sourceClass", "source", "class_a", "classA"], "")),
    target_class: String(firstValue(item, ["target_class", "targetClass", "target", "class_b", "classB"], "")),
    coupling: number(firstValue(item, ["coupling", "count", "co_changes", "coChanges"], 0)),
  };
}

function packageMetricsFromBar(barData) {
  const rows = Array.isArray(barData)
    ? barData
    : asArray(barData?.x).map((name, index) => ({
        name,
        total_loc: barData?.y?.[index],
      }));

  return rows
    .map((item) => ({
      name: firstValue(item, ["name", "package", "package_name", "x", "label"]),
      total_loc: firstValue(item, ["total_loc", "loc", "lines", "y", "value"]),
      class_count: firstValue(item, ["class_count", "classes", "count"], 0),
    }))
    .filter((item) => item.name);
}

function nestedClassMetrics(analysisKind, designSmells, bugPrediction) {
  if (analysisKind === "bug_prediction") {
    return asArray(bugPrediction.high_risk_classes);
  }

  return [
    ...asArray(designSmells.god_classes),
    ...asArray(designSmells.high_coupling),
    ...asArray(designSmells.large_classes),
  ].map((item) => (typeof item === "string" ? { name: item } : item));
}

export function normalizeAnalysisDocument(analysis, analysisKind) {
  if (!analysis) {
    return null;
  }

  // Backend results can come in slightly different shapes. Normalize them here
  // so the charts can use the same fields everywhere.
  const visualizations = analysis.visualizations ?? {};
  const designSmells = analysis.design_smells ?? {};
  const bugPrediction = analysis.bug_prediction ?? {};
  const godClassNames = normalizeNameSet(designSmells.god_classes);
  const bugProbabilityByClass = valueByName(
    bugPrediction.high_risk_classes,
    ["name", "class_name", "class", "id"],
    ["bug_probability", "bugProbability", "probability", "risk_score", "risk"],
  );
  const bugRiskByPackage = valueByName(
    bugPrediction.package_risk,
    ["name", "package", "package_name", "packageName", "id"],
    ["avg_bug_probability", "bug_probability", "probability", "risk_score", "risk"],
  );
  const classSource = analysis.classes?.length
    ? analysis.classes
    : analysis.class_metrics?.length
      ? analysis.class_metrics
      : nestedClassMetrics(analysisKind, designSmells, bugPrediction);
  const classes = asArray(classSource)
    .map((item) => normalizeClassMetric(item, bugProbabilityByClass, godClassNames))
    .filter((item) => item.name);
  const storedPackages = analysis.packages?.length
    ? analysis.packages
    : analysis.package_metrics?.length
      ? analysis.package_metrics
      : bugPrediction.package_risk?.length
        ? bugPrediction.package_risk
        : packageMetricsFromBar(visualizations.packages_bar);
  const packages = asArray(storedPackages).map((item) => normalizePackageMetric(item, bugRiskByPackage));

  return {
    ...analysis,
    analysis_type: analysis.analysis_type ?? analysisKind,
    summary: analysis.summary ?? {},
    classes,
    packages,
    clusters: asArray(analysis.clusters?.length ? analysis.clusters : designSmells.clusters),
    class_couplings: asArray(analysis.class_couplings)
      .map(normalizeClassCoupling)
      .filter((item) => item.source_class && item.target_class && item.coupling > 2),
    visualizations,
  };
}

export function formatNumber(value) {
  return number(value).toLocaleString();
}

export function classComplexity(item) {
  return number(item.cyclomatic_complexity ?? item.complexity);
}

export function rawPackage(item) {
  return String(item.package ?? item.package_name ?? "").trim();
}

export function isUsefulPackageName(name) {
  const normalized = String(name ?? "").trim().toLowerCase();
  return Boolean(
    normalized &&
      normalized !== "unknown" &&
      normalized !== "default" &&
      normalized !== "null" &&
      normalized !== "undefined",
  );
}

export function classPackage(item) {
  const packageName = rawPackage(item) || item.derived_package;
  return isUsefulPackageName(packageName) ? packageName : MISSING_PACKAGE_LABEL;
}

export function classKey(item) {
  return `${classPackage(item)}.${item.name}`;
}

export function godScore(item, maxValues) {
  if (item.is_god_class) {
    return 1;
  }

  const locPart = maxValues.loc ? number(item.loc) / maxValues.loc : 0;
  const methodPart = maxValues.methods ? number(item.methods) / maxValues.methods : 0;
  const complexityPart = maxValues.complexity ? classComplexity(item) / maxValues.complexity : 0;
  const couplingPart = maxValues.coupling ? number(item.coupling) / maxValues.coupling : 0;
  return Math.min(1, locPart * 0.25 + methodPart * 0.3 + complexityPart * 0.2 + couplingPart * 0.25);
}

export function derivePackages(classes, providedPackages = []) {
  const grouped = new Map();
  classes.forEach((item) => {
    const name = classPackage(item);
    const current = grouped.get(name) ?? {
      name,
      class_count: 0,
      total_loc: 0,
      total_methods: 0,
      total_complexity: 0,
      total_coupling: 0,
      total_churn: 0,
      bug_sum: 0,
      bug_count: 0,
      god_classes: 0,
      test_loc: 0,
    };
    const isTest = `${name}.${item.name}`.toLowerCase().includes("test");
    current.class_count += 1;
    current.total_loc += number(item.loc);
    current.total_methods += number(item.methods);
    current.total_complexity += classComplexity(item);
    current.total_coupling += number(item.coupling);
    current.total_churn += number(item.churn ?? item.change_frequency);
    current.god_classes += item.is_god_class ? 1 : 0;
    current.test_loc += isTest ? number(item.loc) : 0;
    if (item.bug_probability != null) {
      current.bug_sum += number(item.bug_probability);
      current.bug_count += 1;
    }
    grouped.set(name, current);
  });

  const usefulProvidedPackages = providedPackages.filter((item) => isUsefulPackageName(item.name));
  if (usefulProvidedPackages.length) {
    // Prefer backend package totals when they exist, but fill gaps from the
    // class rows so the package charts still work with partial analysis output.
    return usefulProvidedPackages.map((item) => ({
      ...(grouped.get(item.name || "default") ?? {}),
      name: item.name || "default",
      class_count: number(item.class_count) || grouped.get(item.name || "default")?.class_count || 0,
      total_loc: number(item.total_loc) || grouped.get(item.name || "default")?.total_loc || 0,
      total_churn: number(item.total_churn) || grouped.get(item.name || "default")?.total_churn || 0,
      avg_complexity: grouped.get(item.name || "default")?.class_count
        ? grouped.get(item.name || "default").total_complexity / grouped.get(item.name || "default").class_count
        : 0,
      avg_bug_probability: item.avg_bug_probability ?? grouped.get(item.name || "default")?.avg_bug_probability ?? null,
    }));
  }

  return [...grouped.values()].map((item) => ({
    ...item,
    avg_complexity: item.class_count ? item.total_complexity / item.class_count : 0,
    avg_bug_probability: item.bug_count ? item.bug_sum / item.bug_count : null,
  }));
}

export function hasUsefulPackageData(classes = [], packages = []) {
  return (
    packages.some((item) => isUsefulPackageName(item.name)) ||
    classes.some((item) => isUsefulPackageName(rawPackage(item)))
  );
}

export function packageLookup(classes = []) {
  return classes.reduce((lookup, item) => {
    if (isUsefulPackageName(rawPackage(item))) {
      lookup.set(item.name, rawPackage(item));
    }
    return lookup;
  }, new Map());
}

export function fillMissingPackages(classes = [], lookup = new Map()) {
  return classes.map((item) => {
    if (isUsefulPackageName(rawPackage(item))) {
      return item;
    }

    const derivedPackage = lookup.get(item.name);
    return derivedPackage ? { ...item, derived_package: derivedPackage } : item;
  });
}

export function percentile(values, ratio) {
  const sorted = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (!sorted.length) {
    return 0;
  }

  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))];
}

export function packageClassMap(classes) {
  return classes.reduce((map, item) => {
    const name = classPackage(item);
    map.set(name, [...(map.get(name) ?? []), item]);
    return map;
  }, new Map());
}

export function packageTestSplit(packages, classMap) {
  return packages.map((item) => {
    const classes = classMap.get(item.name) ?? [];
    const testLoc = classes.reduce((sum, classItem) => {
      const fullName = `${classPackage(classItem)}.${classItem.name}`.toLowerCase();
      return sum + (fullName.includes("test") ? number(classItem.loc) : 0);
    }, 0);
    return {
      name: item.name,
      production: Math.max(0, number(item.total_loc) - testLoc),
      test: testLoc,
    };
  });
}

export function packageCoupling(packages, classes = []) {
  const classToPackage = new Map();

  classes.forEach((item) => {
    const packageName = classPackage(item);
    classToPackage.set(item.name, packageName);
    classToPackage.set(classKey(item), packageName);
  });

  const counts = new Map(packages.map((item) => [
    item.name,
    { name: item.name, afferent: 0, efferent: 0 },
  ]));

  classes.forEach((sourceClass) => {
    const sourcePackage = classPackage(sourceClass);
    const sourceCounts = counts.get(sourcePackage);

    if (!sourceCounts) {
      return;
    }

    const usedClasses = Array.isArray(sourceClass.used_classes) ? sourceClass.used_classes : [];
    usedClasses.forEach((usedClass) => {
      const targetPackage = classToPackage.get(usedClass) ?? classToPackage.get(usedClass.split(".").pop());
      const targetCounts = counts.get(targetPackage);

      if (!targetCounts || targetPackage === sourcePackage) {
        return;
      }

      sourceCounts.efferent += 1;
      targetCounts.afferent += 1;
    });
  });

  return packages.map((item) => {
    const current = counts.get(item.name) ?? { afferent: 0, efferent: 0 };
    return {
      name: item.name,
      afferent: current.afferent,
      efferent: current.efferent,
    };
  });
}

export function packageIncomingUsage(packages, classes = []) {
  const classToPackage = new Map();

  classes.forEach((item) => {
    const packageName = classPackage(item);
    classToPackage.set(item.name, packageName);
    classToPackage.set(classKey(item), packageName);
  });

  const sourcePackagesByTarget = new Map(packages.map((item) => [item.name, new Set()]));

  classes.forEach((sourceClass) => {
    const sourcePackage = classPackage(sourceClass);
    const usedClasses = Array.isArray(sourceClass.used_classes) ? sourceClass.used_classes : [];

    usedClasses.forEach((usedClass) => {
      const targetPackage = classToPackage.get(usedClass) ?? classToPackage.get(usedClass.split(".").pop());
      const sourcePackages = sourcePackagesByTarget.get(targetPackage);

      if (!sourcePackages || targetPackage === sourcePackage) {
        return;
      }

      sourcePackages.add(sourcePackage);
    });
  });

  return packages.map((item) => {
    const sourcePackages = sourcePackagesByTarget.get(item.name) ?? new Set();
    return {
      name: item.name,
      usedByPackageCount: sourcePackages.size,
      usedByPackages: [...sourcePackages].sort(),
    };
  });
}

function normalizedPenalty(value, maxValue, weight) {
  if (!maxValue) {
    return 0;
  }

  return (number(value) / maxValue) * weight;
}

export function packageMaintainability(packages, classes = []) {
  const couplingByPackage = new Map(
    packageCoupling(packages, classes).map((item) => [
      item.name,
      item.afferent + item.efferent,
    ]),
  );
  const enrichedPackages = packages.map((item) => ({
    ...item,
    avg_loc_per_class: number(item.class_count) ? number(item.total_loc) / number(item.class_count) : 0,
    coupling: couplingByPackage.get(item.name) ?? 0,
  }));
  const maxComplexity = Math.max(...enrichedPackages.map((item) => number(item.avg_complexity)), 0);
  const maxSize = Math.max(...enrichedPackages.map((item) => number(item.avg_loc_per_class)), 0);
  const maxCoupling = Math.max(...enrichedPackages.map((item) => number(item.coupling)), 0);
  const maxChurn = Math.max(...enrichedPackages.map((item) => number(item.total_churn)), 0);

  return enrichedPackages.map((item) => {
    const complexityPenalty = normalizedPenalty(item.avg_complexity, maxComplexity, 25);
    const sizePenalty = normalizedPenalty(item.avg_loc_per_class, maxSize, 15);
    const couplingPenalty = normalizedPenalty(item.coupling, maxCoupling, 20);
    const churnPenalty = normalizedPenalty(item.total_churn, maxChurn, 15);
    const bugRiskPenalty = number(item.avg_bug_probability) * 25;
    const health = Math.round(
      100 - complexityPenalty - sizePenalty - couplingPenalty - churnPenalty - bugRiskPenalty,
    );

    return {
      name: item.name,
      maintainability: Math.max(0, Math.min(100, health)),
      complexity_penalty: Math.round(complexityPenalty),
      size_penalty: Math.round(sizePenalty),
      coupling_penalty: Math.round(couplingPenalty),
      churn_penalty: Math.round(churnPenalty),
      bug_risk_penalty: Math.round(bugRiskPenalty),
    };
  });
}

export function smellMatrix(packages, classMap) {
  const allClasses = [...classMap.values()].flat();
  const locLimit = percentile(allClasses.map((item) => number(item.loc)), 0.75);
  const methodLimit = percentile(allClasses.map((item) => number(item.methods)), 0.75);
  const complexityLimit = percentile(allClasses.map((item) => classComplexity(item)), 0.75);

  return packages.map((item) => {
    const classes = classMap.get(item.name) ?? [];
    return [
      classes.filter((classItem) => classItem.is_god_class).length,
      classes.filter((classItem) => number(classItem.loc) >= locLimit && number(classItem.loc) > 0).length,
      classes.filter((classItem) => number(classItem.methods) >= methodLimit && number(classItem.methods) > 0).length,
      classes.filter((classItem) => classComplexity(classItem) >= complexityLimit && classComplexity(classItem) > 0).length,
    ];
  });
}

export function churnTrend(packages) {
  const topPackages = [...packages]
    .sort((a, b) => number(b.total_churn) - number(a.total_churn))
    .slice(0, 10);

  return topPackages.map((item) => ({
    name: item.name,
    churn: number(item.total_churn),
  }));
}

export function StatCard({ icon: Icon, label, value, detail, tone = "cyan", valueSize = "normal" }) {
  const tones = {
    cyan: "bg-cyan-50 text-cyan-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    indigo: "bg-indigo-50 text-indigo-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };
  const valueSizeClass = valueSize === "compact"
    ? "text-lg"
    : "text-2xl";

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className={`mt-2 break-words font-semibold text-slate-950 ${valueSizeClass}`}>{value}</p>
        </div>
        <span className={`rounded-md p-2 ${tones[tone]}`}>
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-sm text-slate-500">{detail}</p>
    </div>
  );
}

export function ChartPanel({ title, description, children, className = "", collapseKey = title, collapsible = true }) {
  const [open, setOpen] = useState(() => chartPanelOpenState.get(collapseKey) ?? true);
  const contentOpen = collapsible ? open : true;

  const toggleOpen = () => {
    setOpen((currentOpen) => {
      const nextOpen = !currentOpen;
      chartPanelOpenState.set(collapseKey, nextOpen);
      return nextOpen;
    });
  };

  return (
    <section className={`overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm shadow-slate-900/5 ${className}`}>
      {collapsible ? (
        <button
          className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-slate-50"
          type="button"
          aria-expanded={open}
          onClick={toggleOpen}
        >
          {open ? (
            <ChevronDown className="h-5 w-5 shrink-0 text-[#34768f]" />
          ) : (
            <ChevronRight className="h-5 w-5 shrink-0 text-[#34768f]" />
          )}
          <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
        </button>
      ) : (
        <div className="px-5 py-4">
        <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
        </div>
      )}

      {contentOpen && (
        <div className="px-5 pb-5">
          {description && (
            <p className="text-sm font-medium text-slate-700">
              {description}
            </p>
          )}
          <div className={description ? "mt-4" : ""}>{children}</div>
        </div>
      )}
    </section>
  );
}

export function ChartNote({ children }) {
  return <p className="mt-3 text-sm text-slate-500">{children}</p>;
}

export function EmptyPanel({ children }) {
  return (
    <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
      {children}
    </div>
  );
}

export function RiskBadge({ value }) {
  const risk = number(value);
  const label = risk >= 0.8 ? "Critical" : risk >= 0.65 ? "High" : risk >= 0.35 ? "Medium" : "Low";
  const className =
    risk >= 0.8
      ? "bg-rose-100 text-rose-700"
      : risk >= 0.65
        ? "bg-orange-100 text-orange-700"
        : risk >= 0.35
          ? "bg-amber-100 text-amber-800"
          : "bg-emerald-100 text-emerald-700";

  return <span className={`rounded px-2 py-1 text-xs font-semibold ${className}`}>{label}</span>;
}

export function RiskLevelBadge({ level }) {
  const normalized = String(level ?? "low").toLowerCase();
  const label = normalized.charAt(0).toUpperCase() + normalized.slice(1);
  const className = {
    critical: "bg-rose-100 text-rose-700",
    high: "bg-orange-100 text-orange-700",
    medium: "bg-amber-100 text-amber-800",
    low: "bg-emerald-100 text-emerald-700",
  }[normalized] ?? "bg-slate-100 text-slate-700";

  return <span className={`rounded px-2 py-1 text-xs font-semibold ${className}`}>{label}</span>;
}
