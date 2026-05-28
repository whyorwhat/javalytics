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

function parentPath(path = "") {
  const parts = path.split("/").filter(Boolean);
  parts.pop();
  return parts.join("/");
}

function sourceDirectory(classItem) {
  return classItem?.source_path ? parentPath(classItem.source_path) : null;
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

function asArray(value) {
  return Array.isArray(value) ? value : [];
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

function normalizeClassMetric(item) {
  const riskScore = number(item?.risk_score);

  return {
    ...item,
    name: String(item?.name ?? ""),
    package: item?.package ?? null,
    source_path: item?.source_path ?? null,
    is_test: Boolean(item?.is_test),
    loc: number(item?.loc),
    methods: number(item?.methods),
    attributes: number(item?.attributes),
    conditions: number(item?.conditions),
    loops: number(item?.loops),
    exceptions: number(item?.exceptions),
    imports: number(item?.imports),
    used_classes: asArray(item?.used_classes).map(String),
    cyclomatic_complexity: number(item?.cyclomatic_complexity ?? 1),
    coupling: number(item?.coupling),
    co_change_coupling: number(item?.co_change_coupling),
    bug_probability: item?.bug_probability == null ? null : number(item.bug_probability),
    churn: number(item?.churn),
    risk_score: riskScore,
    risk_level: String(item?.risk_level ?? riskLevelFromScore(riskScore)),
    cluster_id: item?.cluster_id ?? null,
    is_god_class: Boolean(item?.is_god_class),
  };
}

function normalizePackageMetric(item) {
  const rawName = String(item?.name ?? MISSING_PACKAGE_LABEL);
  const name = isUsefulPackageName(rawName) ? rawName : MISSING_PACKAGE_LABEL;

  return {
    ...item,
    name,
    class_count: number(item?.class_count),
    total_loc: number(item?.total_loc),
    total_churn: number(item?.total_churn),
    avg_bug_probability: item?.avg_bug_probability == null ? null : number(item.avg_bug_probability),
  };
}

function normalizeClassCoupling(item) {
  return {
    ...item,
    source_class: String(item?.source_class ?? ""),
    target_class: String(item?.target_class ?? ""),
    coupling: number(item?.coupling),
  };
}

export function normalizeAnalysisDocument(analysis, analysisKind) {
  if (!analysis) {
    return null;
  }

  const classes = asArray(analysis.classes)
    .map((item) => normalizeClassMetric(item))
    .filter((item) => item.name);
  const packages = asArray(analysis.packages).map((item) => normalizePackageMetric(item));

  return {
    ...analysis,
    analysis_type: analysis.analysis_type ?? analysisKind,
    summary: analysis.summary ?? {},
    classes,
    packages,
    clusters: asArray(analysis.clusters),
    class_couplings: asArray(analysis.class_couplings)
      .map(normalizeClassCoupling)
      .filter((item) => item.source_class && item.target_class && item.coupling > 2),
  };
}

export function formatNumber(value) {
  return number(value).toLocaleString();
}

export function classComplexity(item) {
  return number(item.cyclomatic_complexity);
}

export function rawPackage(item) {
  return String(item.package ?? "").trim();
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
    current.class_count += 1;
    current.total_loc += number(item.loc);
    current.total_methods += number(item.methods);
    current.total_complexity += classComplexity(item);
    current.total_coupling += number(item.coupling);
    current.total_churn += number(item.churn ?? item.change_frequency);
    current.god_classes += item.is_god_class ? 1 : 0;
    current.test_loc += item.is_test ? number(item.loc) : 0;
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
    const productionClass = classes.find((classItem) => !classItem.is_test && classItem.source_path);
    const testClass = classes.find((classItem) => classItem.is_test && classItem.source_path);
    const testLoc = classes.reduce((sum, classItem) => {
      return sum + (classItem.is_test ? number(classItem.loc) : 0);
    }, 0);
    const productionDirectory = sourceDirectory(productionClass);
    const testDirectory = sourceDirectory(testClass);

    return {
      name: item.name,
      productionPackage: productionClass ? classPackage(productionClass) : item.name,
      testPackage: testClass ? classPackage(testClass) : item.name,
      production: Math.max(0, number(item.total_loc) - testLoc),
      test: testLoc,
      productionDirectory,
      testDirectory,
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
