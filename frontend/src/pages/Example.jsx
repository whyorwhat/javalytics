import plotComponentFactory from "react-plotly.js/factory";
import Plotly from "plotly.js/dist/plotly-basic.min.js";
import { AlertTriangle, Boxes, Braces, Layers3 } from "lucide-react";
import projectMetrics from "../data/javaProjectMetrics.json";
import mlAnalysis from "../data/mlAnalysis.json";
import gitLogImpact from "../data/gitLogImpact.json";
import singleClassMetrics from "../data/singleClassMetrics.json";

const createPlotlyComponent = plotComponentFactory.default ?? plotComponentFactory;
const Plot = createPlotlyComponent(Plotly);

const chartConfig = {
  displayModeBar: false,
  responsive: true,
};

const plotLayout = {
  autosize: true,
  margin: { t: 18, r: 18, b: 54, l: 52 },
};

function MetricCard({ icon: Icon, label, value, detail }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
        </div>
        <span className="rounded-md bg-cyan-50 p-2 text-cyan-700">
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-sm text-slate-500">{detail}</p>
    </div>
  );
}

function MetricsReferenceSection() {
  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold">Metrics reference</h2>

      <div className="mt-4 space-y-4 text-sm text-slate-600">
        <div>
          <h3 className="font-semibold">Generic project information</h3>
        </div>

        <div>
          <p>Class metrics:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Number of methods</li>
            <li>Number of classes</li>
            <li>Number of fields</li>
            <li>Public methods + called methods</li>
            <li>Implemented interfaces</li>
          </ul>
        </div>

        <div>
          <p>Method metrics:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Number of statements</li>
            <li>Number of Conditional + loop statements</li>
            <li>Number of Exceptions in throws clauses</li>
            <li>Number of Return points</li>
          </ul>
        </div>

        <div>
          <p>NLP metrics:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Number of block comments</li>
            <li>Avg length of method names</li>
            <li>Number of words in block comments</li>
            <li>Number of words in comments / number of statements</li>
          </ul>
        </div>

        <p>
          For all 3 categories there are several other information: see{" "}
        <a
          href="https://github.com/c2nes/javalang/blob/master/javalang/tree.py"
          className="font-medium text-cyan-700"
          target="_blank"
        >
          javalang tree.py.
        </a>
        </p>

        <div>
          <h3 className="font-semibold">God classes evaluation</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              God classes: |M(C)| &gt; μ(M) + 6σ(M), where M(C) is the set of methods
              in class C and M is the set of all methods across all classes
            </li>
            <li>
              Cluster of methods: cohesive groups of methods operate on the same class
              fields and invoke the same class methods
            </li>
            <li>Silhouette metrics based on K-Means/Agglomerative clustering</li>
            <li>Precision/Recall</li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold">Bug prediction evaluation</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              Bug prone classes deserve intense verification and validation because their
              features point to a high chance that they may contain bugs: complex/long
              methods, a high number of fields/methods, and poor documentation.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function LocByPackageChart({ packages }) {
  return (
    <Plot
      data={[
        {
          type: "bar",
          x: packages.map((item) => item.loc),
          y: packages.map((item) => item.package),
          orientation: "h",
          marker: { color: "#0891b2" },
          hovertemplate: "%{y}<br>%{x} LOC<extra></extra>",
        },
      ]}
      layout={{
        ...plotLayout,
        xaxis: { title: "LOC", gridcolor: "#e2e8f0" },
        yaxis: { automargin: true },
      }}
      config={chartConfig}
      className="h-full w-full"
      useResizeHandler
    />
  );
}

function GitLogImpactChart({ commits }) {
  return (
    <Plot
      data={[
        {
          type: "scatter",
          mode: "lines+markers",
          name: "Classes affected",
          x: commits.map((commit) => commit.date),
          y: commits.map((commit) => commit.classesAffected),
          text: commits.map((commit) => `${commit.hash} - ${commit.message}`),
          line: { color: "#0891b2", width: 3 },
          marker: { color: "#0891b2", size: 8 },
          hovertemplate: "%{x}<br>%{text}<br>%{y} classes affected<extra></extra>",
        },
      ]}
      layout={{
        ...plotLayout,
        xaxis: { title: "Commit date", gridcolor: "#e2e8f0" },
        yaxis: {
          title: "Classes affected",
          rangemode: "tozero",
          dtick: 2,
          gridcolor: "#e2e8f0",
        },
      }}
      config={chartConfig}
      className="h-full w-full"
      useResizeHandler
    />
  );
}

function ClusterBubbleChart({ clusters }) {
  return (
    <div>
      <div className="mt-4 h-80">
        <Plot
          data={[
            {
              type: "scatter",
              mode: "markers+text",
              x: clusters.map((cluster) => cluster.files),
              y: clusters.map((cluster) => cluster.avgComplexity),
              text: clusters.map((_, index) => String(index + 1)),
              textposition: "middle center",
              textfont: { color: "#ffffff", size: 13 },
              marker: {
                color: "#0e7490",
                opacity: 0.78,
                size: clusters.map((cluster) => Math.max(34, cluster.files * 4)),
                sizemode: "diameter",
              },
              hoverinfo: "none",
            },
          ]}
          layout={{
            ...plotLayout,
            xaxis: { title: "Files in cluster", rangemode: "tozero", gridcolor: "#e2e8f0" },
            yaxis: { title: "Average complexity", rangemode: "tozero", gridcolor: "#e2e8f0" },
          }}
          config={chartConfig}
          className="h-full w-full"
          useResizeHandler
        />
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {clusters.map((cluster) => (
          <div key={cluster.id} className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
            <span className="rounded bg-cyan-100 px-2 py-1 text-xs font-medium text-cyan-800">
              Cluster #{cluster.id}
            </span>
            <p className="mt-1">Size: {cluster.files} files. Complexity: {cluster.avgComplexity}</p>
            <p className="mt-1">
              Classes: {cluster.representativeClasses.join(", ")}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MlAlgorithmComparisonChart({ algorithms }) {
  return (
    <Plot
      data={[
        {
          type: "bar",
          name: "Precision",
          x: algorithms.map((item) => item.algorithm),
          y: algorithms.map((item) => item.precision),
          marker: { color: "orange" },
          hovertemplate: "%{x}<br>Precision: %{y:.2f}<extra></extra>",
        },
        {
          type: "bar",
          name: "Recall",
          x: algorithms.map((item) => item.algorithm),
          y: algorithms.map((item) => item.recall),
          marker: { color: "blue" },
          hovertemplate: "%{x}<br>Recall: %{y:.2f}<extra></extra>",
        },
      ]}
      layout={{
        ...plotLayout,
        barmode: "group",
        legend: { orientation: "h", x: 0, y: 1.14 },
        xaxis: { title: "Algorithm", automargin: true },
        yaxis: {
          title: "Score",
          range: [0, 1],
          tickformat: ".0%",
        },
      }}
      config={chartConfig}
      className="h-full w-full"
      useResizeHandler
    />
  );
}

function SingleClassMetricsChart({ classMetrics }) {
  return (
    <Plot
      data={[
        {
          type: "bar",
          x: classMetrics.metrics.map((metric) => metric.label),
          y: classMetrics.metrics.map((metric) => metric.value),
          marker: { color: "#0e7490" },
          hovertemplate: "%{x}<br>%{y}<extra></extra>",
        },
      ]}
      layout={{
        ...plotLayout,
        xaxis: { title: "Metric", automargin: true, },
        yaxis: { title: "Count", rangemode: "tozero", },
      }}
      config={chartConfig}
      className="h-full w-full"
      useResizeHandler
    />
  );
}

function Example() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Page header section */}
        <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">
              {projectMetrics.project.name}
            </h1>
          </div>
        </div>

        {/* Summary metrics section */}
        <div className="grid gap-4 grid-cols-4">
          <MetricCard icon={Braces} label="Lines of code" value={projectMetrics.project.loc} />
          <MetricCard icon={Boxes} label="Classes" value={projectMetrics.project.classes}/>
          <MetricCard icon={Layers3} label="Methods" value={projectMetrics.project.methods} />
          <MetricCard icon={AlertTriangle} label="God classes" value={projectMetrics.godClasses.length} />
        </div>

        {/* LOC by package section */}
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
            <h2 className="text-lg font-semibold text-slate-900">LOC by package</h2>
            <div className="h-80">
              <LocByPackageChart packages={projectMetrics.packageMetrics} />
            </div>
          </div>
        </div>

        {/* Git log impact section */}
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Git log impact</h2>
          <div className="mt-4 h-80">
            <GitLogImpactChart commits={gitLogImpact.commits} />
          </div>
        </div>

        {/* File clusters section */}
        <div className="mt-6">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">File clusters</h2>
              <ClusterBubbleChart clusters={mlAnalysis.fileClusters} />
            </div>
        </div>

        {/* ML algorithm comparison section */}
        <div className="mt-6 grid gap-6 xl:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">ML algorithm comparison</h2>
            <div className="mt-4 h-80">
              <MlAlgorithmComparisonChart algorithms={mlAnalysis.algorithmComparison} />
            </div>
          </div>
        </div>

        {/* Bug prediction and god classes section */}
        <div className="mt-6 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <h2 className="text-lg font-semibold text-slate-900">Buggy class prediction</h2>
            </div>
            <div className="overflow-hidden rounded-md border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-100 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Package</th>
                    <th className="px-4 py-3">Probability</th>
                    <th className="px-4 py-3">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {mlAnalysis.bugPrediction.buggyClasses.map((item) => (
                    <tr key={`${item.package}.${item.name}`}>
                      <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                      <td className="px-4 py-3 text-slate-600">{item.package}</td>
                      <td className="px-4 py-3 text-slate-600">{Math.round(item.probability * 100)}%</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-amber-100 px-2 py-1 text-xs font-medium uppercase text-amber-800">
                          {item.risk}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">God classes</h2>
            <div className="mt-4 space-y-3">
              {projectMetrics.godClasses.map((item) => (
                <div key={`${item.package}.${item.name}`} className="rounded-md border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="mt-1 text-sm text-slate-500">{item.package}</p>
                    </div>
                    <span className="rounded bg-rose-100 px-2 py-1 text-xs font-medium text-rose-700">
                      {item.complexity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Single class metrics section */}
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">{singleClassMetrics.name} analysis</h2>
          <p className="mt-1 text-sm text-slate-500">
            {singleClassMetrics.package}
          </p>
          <div className="mt-4 h-80">
            <SingleClassMetricsChart classMetrics={singleClassMetrics} />
          </div>
        </div>

        {/* Metrics reference section */}
        <MetricsReferenceSection />
      </div>
    </main>
  );
}

export default Example;
