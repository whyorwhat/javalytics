import { useEffect, useMemo, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Code2, ExternalLink, GitCommitHorizontal, X } from "lucide-react";
import { useParams } from "react-router-dom";
import BackBtn from "../components/buttons/BackBtn.jsx";
import {getLatestAnalysis, getProject, getProjectTargets, startAnalysis} from "../services/apis.js";
import BaseMetricsTab from "../components/project-analysis/tabs/BaseMetricsTab.jsx";
import BugAnalysisTab from "../components/project-analysis/tabs/BugAnalysisTab.jsx";
import ClassCommitHistoryChart from "../components/project-analysis/bugs/ClassCommitHistoryChart.jsx";
import CodeBrowserModal from "../components/project-analysis/modals/CodeBrowserModal.jsx";
import DesignSmellsTab from "../components/project-analysis/tabs/DesignSmellsTab.jsx";
import MetricsGuideModal from "../components/project-analysis/modals/MetricsGuideModal.jsx";
import {derivePackages, fillMissingPackages, normalizeAnalysisDocument, number, packageLookup} from "../components/project-analysis/analysisShared.jsx";

const analysisTabs = [
  { id: "base", label: "Package inspection" },
  { id: "design", label: "Design smells analysis" },
  { id: "bugs", label: "Bug smells analysis" },
];

const referenceTools = [
  { id: "guide", label: "Metrics guide", icon: BookOpen },
  { id: "code", label: "Code browser", icon: Code2 },
  { id: "commits", label: "Class commits", icon: GitCommitHorizontal },
];

const tabAnalysis = {
  base: {
    type: "bug_prediction",
    title: "Package inspection",
    action: "Run package inspection",
    message: "Run the package inspection analysis to inspect project size, structure, complexity, and package health.",
  },
  design: {
    type: "design_smells",
    title: "Design smells analysis",
    action: "Run design smells analysis",
    message: "Run the design class analysis to detect classes with too many responsibilities.",
  },
  bugs: {
    type: "bug_prediction",
    title: "Bug smells analysis",
    action: "Run buggy smell analysis",
    message: "Run the buggy smell analysis to inspect predicted bug risk across classes and packages.",
  },
};

const modalTitles = {
  guide: "Metrics guide",
  code: "Code browser",
  commits: "Class commit history",
};

function formatDate(date) {
  if (!date) return "Unknown";
  return new Date(date).toLocaleString();
}

function formatStatus(status) {
  return String(status || "unknown").replaceAll("_", " ");
}

function formatNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed.toLocaleString() : "0";
}

function normalizeLanguages(languages, primaryLanguage) {
  if (Array.isArray(languages)) return languages;

  if (languages && typeof languages === "object") {
    return Object.keys(languages);
  }

  return primaryLanguage ? [primaryLanguage] : [];
}

function latestAnalysisDate(designAnalysis, bugAnalysis) {
  return (
    designAnalysis?.analysis_timestamp ||
    bugAnalysis?.analysis_timestamp ||
    designAnalysis?.updated_at ||
    bugAnalysis?.updated_at ||
    designAnalysis?.created_at ||
    bugAnalysis?.created_at
  );
}

function SidebarRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 py-1.5 text-xs last:border-0">
      <dt className="shrink-0 font-semibold uppercase text-slate-500">{label}</dt>
      <dd className="min-w-0 truncate text-right font-semibold text-slate-900" title={String(value)}>
        {value}
      </dd>
    </div>
  );
}

function ProjectSidebar({
  project,
  projectId,
  designAnalysis,
  bugAnalysis,
  referenceTools,
  onOpenReference,
  collapsed,
  onToggleCollapsed,
}) {
  const languages = normalizeLanguages(project?.languages, project?.language);
  const hasAnalysis = Boolean(designAnalysis || bugAnalysis);
  const status = hasAnalysis ? "analyzed" : project?.metrics_status;

  if (collapsed) {
    return (
      <aside className="flex h-full min-h-0 flex-col items-center border-r border-cyan-200 bg-cyan-50/70 px-2 py-4 shadow-sm shadow-cyan-900/5">
        <button
          aria-label="Expand sidebar"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-cyan-100 bg-cyan-50/60 text-[#34768f] transition hover:border-[#34768f] hover:bg-white"
          type="button"
          onClick={onToggleCollapsed}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </aside>
    );
  }

  return (
    <aside className="flex h-full min-h-0 flex-col border-r border-cyan-200 bg-cyan-50/70 px-4 py-4 shadow-sm shadow-cyan-900/5">
      <div className="flex justify-end">
        <button
          aria-label="Collapse sidebar"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-cyan-100 bg-cyan-50/60 text-[#34768f] transition hover:border-[#34768f] hover:bg-white"
          type="button"
          onClick={onToggleCollapsed}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      </div>

      <div className="mt-4 min-w-0">
        <p className="text-xs font-semibold uppercase text-[#34768f]">Repository</p>
        <h1 className="mt-1 truncate text-2xl font-bold tracking-tight text-slate-950" title={project?.repository_name || projectId}>
          {project?.repository_name || projectId}
        </h1>
        {project?.description ? (
          <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-600">{project.description}</p>
        ) : (
          <p className="mt-2 text-xs text-slate-500">No repository description available.</p>
        )}
      </div>

      <div className="mt-4 min-h-0 flex-1 overflow-hidden">
        <section>
          <h2 className="text-xs font-bold uppercase text-slate-500">Project info</h2>
          <dl className="mt-2">
            <SidebarRow label="Imported" value={formatDate(project?.created_at)} />
            <SidebarRow label="Analysis" value={formatDate(latestAnalysisDate(designAnalysis, bugAnalysis))} />
            <SidebarRow label="Project ID" value={project?.project_id || "Unknown"} />
            <SidebarRow label="Status" value={formatStatus(status)} />
          </dl>
        </section>

        <section className="mt-4">
          <h2 className="text-xs font-bold uppercase text-slate-500">GitHub</h2>
          <dl className="mt-2">
            <SidebarRow label="Branch" value={project?.default_branch || "Unknown"} />
            <SidebarRow label="Stars" value={formatNumber(project?.stars)} />
            <SidebarRow label="Forks" value={formatNumber(project?.forks)} />
            <SidebarRow label="Commits" value={formatNumber(project?.commits)} />
            <SidebarRow label="Issues" value={formatNumber(project?.issues)} />
          </dl>

          {languages.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {languages.map((language) => (
                <span
                  className="rounded border border-cyan-100 bg-cyan-50 px-2 py-0.5 text-[11px] font-bold text-slate-700"
                  key={language}
                >
                  {language}
                </span>
              ))}
            </div>
          )}

          {project?.github_url && (
            <a
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#34768f] hover:text-[#34768f]"
              href={project.github_url}
              target="_blank"
              rel="noreferrer"
            >
              GitHub
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </section>
      </div>

      <section className="mt-auto rounded-lg border border-[#285d70] bg-[#285d70] p-3 shadow-sm shadow-cyan-950/10">
        <h2 className="text-[13px] font-bold uppercase text-cyan-50">Support tools</h2>
        <div className="mt-3 grid gap-2.5">
          {referenceTools.map((tool) => {
            const Icon = tool.icon;

            return (
              <button
                className="inline-flex items-center justify-center gap-2.5 rounded-md border border-cyan-100/70 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#285d70] shadow-sm shadow-cyan-950/10 transition hover:border-white hover:bg-cyan-50"
                key={tool.id}
                type="button"
                onClick={() => onOpenReference(tool.id)}
              >
                <Icon className="h-4.5 w-4.5" />
                {tool.label}
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}

async function getExistingAnalysis(projectId, analysisType) {
  try {
    return await getLatestAnalysis(projectId, analysisType);
  } catch (error) {
    // A missing analysis is a normal dashboard state: we show the "run analysis"
    // panel instead of treating it like the whole page failed.
    if (String(error.message).includes("Analysis not found")) {
      return null;
    }

    throw error;
  }
}

async function runAnalysis(projectId, analysisType, commitHash) {
  try {
    await startAnalysis(projectId, analysisType, commitHash);
  } catch (error) {
    if (!String(error.message).includes("already been analyzed")) {
      throw error;
    }
  }

  return getLatestAnalysis(projectId, analysisType);
}

function StartAnalysisPanel({ disabled, error, tab, onStart }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-950">{tab.title}</h2>
      <p className="mt-2 max-w-3xl text-sm text-slate-600">{tab.message}</p>

      <button
        className="mt-5 rounded-md bg-[#34768f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#285d70] disabled:opacity-50"
        type="button"
        disabled={disabled}
        onClick={onStart}
      >
        {disabled ? "Running analysis..." : tab.action}
      </button>

      {error && (
        <p className="mt-4 text-sm font-semibold text-red-700">
          Could not run analysis: {error}
        </p>
      )}
    </div>
  );
}

function ProjectAnalysis() {
  const { projectId } = useParams();
  const [activeTab, setActiveTab] = useState("base");
  const [project, setProject] = useState(null);
  const [projectTargets, setProjectTargets] = useState({});
  const [designAnalysis, setDesignAnalysis] = useState(null);
  const [bugAnalysis, setBugAnalysis] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [runningTab, setRunningTab] = useState(null);
  const [analysisError, setAnalysisError] = useState(null);
  const [codeTarget, setCodeTarget] = useState(null);
  const [referenceModal, setReferenceModal] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      setStatus("loading");
      setError(null);

      try {
        const projectData = await getProject(projectId);
        const [designData, bugData, targetData] = await Promise.all([
          getExistingAnalysis(projectId, "design_smells"),
          getExistingAnalysis(projectId, "bug_prediction"),
          getProjectTargets(),
        ]);

        if (!ignore) {
          setProject(projectData);
          setProjectTargets(targetData?.targets ?? {});
          setDesignAnalysis(normalizeAnalysisDocument(designData, "design_smells"));
          setBugAnalysis(normalizeAnalysisDocument(bugData, "bug_prediction"));
          setStatus("success");
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message);
          setStatus("error");
        }
      }
    }

    loadDashboard();

    return () => {
      ignore = true;
    };
  }, [projectId]);

  async function handleRunAnalysis() {
    const selected = tabAnalysis[activeTab];
    const commitHash = project?.default_branch || "latest";

    setRunningTab(activeTab);
    setAnalysisError(null);

    try {
      const analysis = await runAnalysis(projectId, selected.type, commitHash);

      if (selected.type === "design_smells") {
        setDesignAnalysis(normalizeAnalysisDocument(analysis, "design_smells"));
      } else {
        setBugAnalysis(normalizeAnalysisDocument(analysis, "bug_prediction"));
      }

      const refreshedProject = await getProject(projectId);
      setProject(refreshedProject);
    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setRunningTab(null);
    }
  }

  function openCodeTarget(type, name, path = null) {
    // The timestamp is intentional. It lets users click the same chart item twice
    // and still nudges the code browser to reopen/scroll to that target.
    setCodeTarget({ type, name, path, key: `${type}:${name}:${path ?? ""}:${Date.now()}` });
    setReferenceModal("code");
    setAnalysisError(null);
  }

  const dashboardData = useMemo(() => {
    const designClasses = designAnalysis?.classes ?? [];
    const designPackageLookup = packageLookup(designClasses);
    // Bug-prediction output can be lighter than design-smell output, so we borrow
    // package names from the design data when the class names match.
    const bugClasses = fillMissingPackages(bugAnalysis?.classes ?? [], designPackageLookup);
    const designPackages = designAnalysis?.packages ?? [];
    const bugPackages = bugAnalysis?.packages ?? [];
    const metricScore = (classes = [], packages = []) =>
      classes.reduce((sum, item) => sum + number(item.loc) + number(item.methods), 0) +
      packages.reduce((sum, item) => sum + number(item.total_loc) + number(item.class_count), 0);
    // The base tab should use whichever analysis came back with the richer
    // structural metrics, because both analyses can carry class/package basics.
    const useDesignForBase = metricScore(designClasses, designPackages) >= metricScore(bugClasses, bugPackages);
    const baseClasses = useDesignForBase ? designClasses : bugClasses;
    const basePackages = useDesignForBase ? designPackages : bugPackages;
    const bugRiskByPackage = new Map(bugPackages.map((item) => [item.name, item.avg_bug_probability]));
    const bugPackagesForDashboard = metricScore(bugClasses, bugPackages) > 0
      ? bugPackages
      : designPackages.map((item) => ({
          ...item,
          avg_bug_probability: bugRiskByPackage.get(item.name) ?? item.avg_bug_probability,
        }));

    return {
      base: {
        summary: (useDesignForBase ? designAnalysis?.summary : bugAnalysis?.summary) ?? {},
        classes: baseClasses,
        packages: derivePackages(baseClasses, basePackages),
        clusters: [],
      },
      design: {
        summary: designAnalysis?.summary ?? {},
        classes: designClasses,
        packages: derivePackages(designClasses, designAnalysis?.packages),
        clusters: designAnalysis?.clusters ?? [],
      },
      bugs: {
        summary: bugAnalysis?.summary ?? {},
        classes: bugClasses,
        packages: derivePackages(bugClasses.length ? bugClasses : designClasses, bugPackagesForDashboard),
        clusters: [],
        class_couplings: bugAnalysis?.class_couplings ?? [],
      },
    };
  }, [bugAnalysis, designAnalysis]);

  const activeAnalysisReady =
    activeTab === "design"
      ? Boolean(designAnalysis)
      : activeTab === "bugs"
        ? Boolean(bugAnalysis)
        : Boolean(bugAnalysis || designAnalysis);
  const selectedTab = tabAnalysis[activeTab];
  const bugClassesWithChurn = dashboardData.bugs.classes.map((item) => ({
    ...item,
    churn: number(item.churn ?? item.change_frequency),
  }));

  function openReferenceTool(toolId) {
    setReferenceModal(toolId);
    setAnalysisError(null);
  }

  return (
    <main className="flex h-[calc(100vh-5rem)] flex-col overflow-hidden bg-slate-50 text-slate-900">
      <div className="shrink-0 border-b border-cyan-100 bg-white px-4 py-3 shadow-sm shadow-cyan-900/5 sm:px-6 lg:px-8">
        <BackBtn text="Back to dashboard" to="/" />
      </div>
      <div
        className={`grid min-h-0 flex-1 ${
          sidebarCollapsed
            ? "grid-cols-[3.5rem_minmax(0,1fr)]"
            : "grid-cols-[17rem_minmax(0,1fr)] lg:grid-cols-[18rem_minmax(0,1fr)]"
        }`}
      >
        {status === "success" && project ? (
          <ProjectSidebar
            project={project}
            projectId={projectId}
            designAnalysis={designAnalysis}
            bugAnalysis={bugAnalysis}
            referenceTools={referenceTools}
            onOpenReference={openReferenceTool}
            collapsed={sidebarCollapsed}
            onToggleCollapsed={() => setSidebarCollapsed((current) => !current)}
          />
        ) : (
          <aside className="h-full border-r border-cyan-200 bg-cyan-50/70 px-4 py-4 shadow-sm shadow-cyan-900/5" />
        )}

        <div className="min-h-0 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">

        {status === "loading" && (
          <div className="mt-8 rounded-lg border border-slate-200 bg-white p-6 text-slate-600 shadow-sm">
            Preparing the analysis dashboard...
          </div>
        )}

        {status === "error" && (
          <div className="mt-8 rounded-lg border border-red-200 bg-red-50 p-6 font-semibold text-red-700">
            Could not load analysis: {error}
          </div>
        )}

        {status === "success" && project && (
            <>
              <div className="overflow-x-auto border-b border-cyan-100">
                <div className="flex min-w-max gap-2">
                  {analysisTabs.map((tab) => (
                      <button
                          className={`rounded-t-md px-4 py-3 text-sm font-semibold transition ${
                              activeTab === tab.id
                                  ? "bg-[#34768f] text-white shadow-sm shadow-cyan-900/20"
                                  : "bg-white text-slate-600 hover:bg-cyan-50 hover:text-[#34768f]"
                          }`}
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(tab.id);
                            setAnalysisError(null);
                          }}
                      >
                        {tab.label}
                      </button>
                  ))}
                </div>
              </div>

              <section className="mt-6">
                {!activeAnalysisReady && (
                  <StartAnalysisPanel
                    disabled={Boolean(runningTab)}
                    error={analysisError}
                    tab={selectedTab}
                    onStart={handleRunAnalysis}
                  />
                )}

                {activeAnalysisReady && activeTab === "base" && (
                  <BaseMetricsTab analysis={dashboardData.base} targets={projectTargets} onOpenCode={openCodeTarget} />
                )}
                {activeAnalysisReady && activeTab === "design" && (
                  <DesignSmellsTab analysis={dashboardData.design} targets={projectTargets} onOpenCode={openCodeTarget} />
                )}
                {activeAnalysisReady && activeTab === "bugs" && (
                  <BugAnalysisTab analysis={dashboardData.bugs} targets={projectTargets} onOpenCode={openCodeTarget} />
                )}
              </section>

              {referenceModal && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 px-4 py-6"
                  role="presentation"
                  onClick={() => setReferenceModal(null)}
                >
                  <div
                    className="max-h-[92vh] w-[min(96vw,1280px)] overflow-hidden rounded-2xl bg-slate-50 shadow-[0_24px_80px_rgba(15,23,42,0.28)] outline-none"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="reference-modal-title"
                    onClick={(event) => event.stopPropagation()}
                  >
                  <div className="flex items-center justify-between border-b border-cyan-100 bg-white px-5 py-4">
                    <h2 id="reference-modal-title" className="text-lg font-semibold text-slate-950">
                      {modalTitles[referenceModal]}
                    </h2>
                    <button
                      className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                      type="button"
                      aria-label="Close modal"
                      onClick={() => setReferenceModal(null)}
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="max-h-[calc(92vh-65px)] overflow-auto p-5">
                    {referenceModal === "guide" && <MetricsGuideModal />}
                    {referenceModal === "code" && <CodeBrowserModal projectId={projectId} target={codeTarget} />}
                    {referenceModal === "commits" && (
                      <ClassCommitHistoryChart classes={bugClassesWithChurn} commitHistory={project.commit_history} />
                    )}
                  </div>
                  </div>
                </div>
              )}
            </>
        )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default ProjectAnalysis;
