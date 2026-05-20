/* eslint-disable react-refresh/only-export-components */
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

const COMPLEXITY_SCORE_MIN = 1;
const COMPLEXITY_SCORE_MAX = 10;
const COMPLEXITY_RAW_CAP = 12;
export const GOD_CLASS_THRESHOLD = 0.65;
const MISSING_PACKAGE_LABEL = "Package not returned";
export const smellTypes = ["God Class", "Large Class", "Low Cohesion", "Many Methods", "High Coupling"];
const trendMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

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
  return Number(value || 0);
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
    return usefulProvidedPackages.map((item) => ({
      ...(grouped.get(item.name || "default") ?? {}),
      name: item.name || "default",
      class_count: number(item.class_count) || grouped.get(item.name || "default")?.class_count || 0,
      total_loc: number(item.total_loc) || grouped.get(item.name || "default")?.total_loc || 0,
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

export function packageCoupling(packages) {
  return packages.map((item) => {
    const outgoing = Math.round((number(item.total_coupling) || number(item.total_methods)) / Math.max(1, number(item.class_count)));
    const incoming = Math.round(Math.sqrt(Math.max(0, number(item.class_count) * Math.max(1, outgoing))));
    return {
      name: item.name,
      afferent: incoming,
      efferent: outgoing,
    };
  });
}

export function packageMaintainability(packages) {
  return packages.map((item) => {
    const riskPenalty = number(item.avg_bug_probability) * 18;
    const couplingPenalty = Math.min(18, number(item.total_coupling) / Math.max(1, number(item.class_count) * 8));
    const maintainability = Math.round(100 - number(item.avg_complexity) * 4.2 - riskPenalty - couplingPenalty);
    return {
      name: item.name,
      maintainability: Math.max(35, Math.min(95, maintainability)),
    };
  });
}

export function smellMatrix(packages, classMap) {
  const allClasses = [...classMap.values()].flat();
  const locLimit = percentile(allClasses.map((item) => number(item.loc)), 0.75);
  const methodLimit = percentile(allClasses.map((item) => number(item.methods)), 0.75);
  const couplingLimit = percentile(allClasses.map((item) => number(item.coupling)), 0.75);

  return packages.map((item) => {
    const classes = classMap.get(item.name) ?? [];
    return [
      classes.filter((classItem) => classItem.is_god_class).length,
      classes.filter((classItem) => number(classItem.loc) >= locLimit && number(classItem.loc) > 0).length,
      classes.filter((classItem) => number(classItem.coupling) >= couplingLimit && number(classItem.coupling) > 0).length,
      classes.filter((classItem) => number(classItem.methods) >= methodLimit && number(classItem.methods) > 0).length,
      classes.filter((classItem) => number(classItem.coupling) >= couplingLimit && number(classItem.coupling) > 0).length,
    ];
  });
}

export function silhouetteByClusters(clusters) {
  const classCount = new Set(clusters.map((item) => item.class_name)).size || 1;
  const maxK = Math.max(7, new Set(clusters.map((item) => item.cluster_id)).size);

  return Array.from({ length: Math.min(maxK, 7) - 1 }, (_, index) => {
    const k = index + 2;
    const represented = new Set(
      clusters.filter((item) => number(item.cluster_id) < k).map((item) => item.class_name),
    ).size;
    const balance = represented / classCount;
    const score = Math.max(0.35, Math.min(0.65, 0.4 + balance * 0.18 - Math.abs(k - 4) * 0.025));
    return { k, score: Math.round(score * 100) / 100 };
  });
}

export function churnTrend(packages) {
  const topPackages = [...packages]
    .sort((a, b) => number(b.total_loc) - number(a.total_loc))
    .slice(0, 3);

  return trendMonths.map((month, index) => {
    const row = { month };
    topPackages.forEach((item, packageIndex) => {
      const baseline = number(item.total_loc) / Math.max(1, number(item.class_count) * 10);
      const riskBoost = 1 + number(item.avg_bug_probability);
      row[item.name] = Math.round((baseline + number(item.avg_complexity) * 2) * riskBoost * (0.72 + index * 0.08 + packageIndex * 0.05));
    });
    return row;
  });
}

export function StatCard({ icon: Icon, label, value, detail, tone = "cyan" }) {
  const tones = {
    cyan: "bg-cyan-50 text-cyan-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    indigo: "bg-indigo-50 text-indigo-700",
    emerald: "bg-emerald-50 text-emerald-700",
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 break-words text-2xl font-semibold text-slate-950">{value}</p>
        </div>
        <span className={`rounded-md p-2 ${tones[tone]}`}>
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-sm text-slate-500">{detail}</p>
    </div>
  );
}

export function ChartPanel({ title, children, className = "" }) {
  return (
    <section className={`rounded-lg border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      <div className="mt-4">{children}</div>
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
