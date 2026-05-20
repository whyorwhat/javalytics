import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import BackBtn from "../components/buttons/BackBtn.jsx";
import {
  getAnalysisById,
  getAnalysisRuns,
  getLatestAnalysis,
  getProject,
  startAnalysis,
} from "../services/apis.js";
import BaseMetricsTab from "./project-analysis/BaseMetricsTab.jsx";
import BugAnalysisTab from "./project-analysis/BugAnalysisTab.jsx";
import GodClassTab from "./project-analysis/GodClassTab.jsx";
import {
  derivePackages,
  fillMissingPackages,
  hasUsefulPackageData,
  packageLookup,
} from "./project-analysis/analysisShared.jsx";
import ProjectGitHubMetadata from "../components/project/ProjectGitHubMetadata.jsx";
import ProjectInfo from "../components/project/ProjectInfo.jsx";

async function safeGetAnalysis(loader) {
  try {
    return await loader();
  } catch (error) {
    if (String(error.message).includes("Analysis not found")) {
      return null;
    }

    throw error;
  }
}

function ProjectAnalysis() {
  const { projectId } = useParams();
  const [hasAnalysis, setHasAnalysis] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState("base");
  const [project, setProject] = useState(null);
  const [designAnalysis, setDesignAnalysis] = useState(null);
  const [bugAnalysis, setBugAnalysis] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [designRuns, setDesignRuns] = useState([]);
  const [bugRuns, setBugRuns] = useState([]);
  const [selectedDesignId, setSelectedDesignId] = useState("latest");
  const [selectedBugId, setSelectedBugId] = useState("latest");

  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      setStatus("loading");
      setError(null);

      try {
        const projectData = await getProject(projectId);

        let designData = null;
        let bugData = null;

        try {
          const [designRunsData, bugRunsData] = await Promise.all([
            getAnalysisRuns(projectId, "design_smells"),
            getAnalysisRuns(projectId, "bug_prediction"),
          ]);

          setDesignRuns(designRunsData);
          setBugRuns(bugRunsData);

          if (designRunsData.length > 0 || bugRunsData.length > 0) {
            const [latestDesignData, latestBugData] = await Promise.all([
              safeGetAnalysis(() => getLatestAnalysis(projectId, "design_smells")),
              safeGetAnalysis(() => getLatestAnalysis(projectId, "bug_prediction")),
            ]);

            designData = latestDesignData;
            bugData = latestBugData;
          }
        } catch (analysisError) {
          if (!String(analysisError.message).includes("Analysis not found")) {
            throw analysisError;
          }
        }

        if (!ignore) {
          setProject(projectData);
          setDesignAnalysis(designData);
          setBugAnalysis(bugData);
          setHasAnalysis(Boolean(designData || bugData));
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

  const dashboardData = useMemo(() => {
    const designClasses = designAnalysis?.classes ?? [];
    const designPackageLookup = packageLookup(designClasses);
    const bugClasses = fillMissingPackages(bugAnalysis?.classes ?? [], designPackageLookup);
    const bugHasPackageData = hasUsefulPackageData(bugClasses, bugAnalysis?.packages);
    const designHasPackageData = hasUsefulPackageData(designClasses, designAnalysis?.packages);
    const baseClasses = bugHasPackageData || !designHasPackageData ? bugClasses : designClasses;
    const basePackages = bugHasPackageData || !designHasPackageData
      ? bugAnalysis?.packages
      : designAnalysis?.packages;

    return {
      base: {
        summary: (bugHasPackageData || !designHasPackageData ? bugAnalysis?.summary : designAnalysis?.summary) ?? {},
        classes: baseClasses,
        packages: derivePackages(baseClasses, basePackages),
        clusters: [],
      },
      god: {
        summary: designAnalysis?.summary ?? {},
        classes: designClasses,
        packages: derivePackages(designClasses, designAnalysis?.packages),
        clusters: designAnalysis?.clusters ?? [],
      },
      bugs: {
        summary: bugAnalysis?.summary ?? {},
        classes: bugClasses,
        packages: derivePackages(bugClasses, bugAnalysis?.packages),
        clusters: [],
      },
    };
  }, [bugAnalysis, designAnalysis]);

  async function runFullAnalysis() {
    setAnalyzing(true);
    setError(null);

    try {
      const commitHash = project?.default_branch || "latest";

      await Promise.all([
        startAnalysis(projectId, "design_smells", commitHash),
        startAnalysis(projectId, "bug_prediction", commitHash),
      ]);

      const [designData, bugData] = await Promise.all([
        getLatestAnalysis(projectId, "design_smells"),
        getLatestAnalysis(projectId, "bug_prediction"),
      ]);

      setDesignAnalysis(designData);
      setBugAnalysis(bugData);

      const [designRunsData, bugRunsData] = await Promise.all([
        getAnalysisRuns(projectId, "design_smells"),
        getAnalysisRuns(projectId, "bug_prediction"),
      ]);

      setDesignRuns(designRunsData);
      setBugRuns(bugRunsData);
      setSelectedDesignId("latest");
      setSelectedBugId("latest");

      setHasAnalysis(true);
      setStatus("success");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    } finally {
      setAnalyzing(false);
    }
  }

  async function loadSelectedAnalysis(nextDesignId, nextBugId) {
    setStatus("loading");
    setError(null);

    try {
      const [designData, bugData] = await Promise.all([
        safeGetAnalysis(() =>
            nextDesignId === "latest"
                ? getLatestAnalysis(projectId, "design_smells")
                : getAnalysisById(projectId, "design_smells", nextDesignId)
        ),

        safeGetAnalysis(() =>
            nextBugId === "latest"
                ? getLatestAnalysis(projectId, "bug_prediction")
                : getAnalysisById(projectId, "bug_prediction", nextBugId)
        ),
      ]);

      setDesignAnalysis(designData);
      setBugAnalysis(bugData);
      setHasAnalysis(Boolean(designData || bugData));
      setStatus("success");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  useEffect(() => {
    if (activeTab === "god" && !designAnalysis) {
      setActiveTab("base");
    }

    if (activeTab === "bugs" && !bugAnalysis) {
      setActiveTab("base");
    }
  }, [activeTab, designAnalysis, bugAnalysis]);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <BackBtn text="Back to dashboard" to="/" />

        <header className="mt-6">
          <h1 className="mt-2 text-4xl tracking-tight text-slate-950">
            Analyzing{" "}
            <span className="font-semibold text-slate-900">
              {project?.repository_name || projectId}
            </span>
          </h1>
        </header>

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
              <ProjectInfo
                  project={project}
                  designAnalysis={designAnalysis}
                  bugAnalysis={bugAnalysis}
              />

              <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-xl font-semibold text-slate-950">
                  Repository metadata
                </h2>

                <ProjectGitHubMetadata project={project} />
              </section>

              {hasAnalysis && (
                  <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="text-xl font-semibold text-slate-950">
                    Analysis run
                  </h2>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="grid gap-2">
                      <span className="text-sm font-semibold text-slate-700">
                        Design smells analysis
                      </span>

                      <select
                          className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                          value={selectedDesignId}
                          onChange={(event) => {
                            const value = event.target.value;
                            setSelectedDesignId(value);
                            loadSelectedAnalysis(value, selectedBugId);
                          }}
                      >
                        <option value="latest">Latest</option>

                        {designRuns.map((run) => (
                            <option key={run._id} value={run._id}>
                              {new Date(run.analysis_timestamp).toLocaleString()} · {run.commit_hash}
                            </option>
                        ))}
                      </select>
                    </label>

                    <label className="grid gap-2">
                      <span className="text-sm font-semibold text-slate-700">
                        Bug prediction analysis
                      </span>

                      <select
                          className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                          value={selectedBugId}
                          onChange={(event) => {
                            const value = event.target.value;
                            setSelectedBugId(value);
                            loadSelectedAnalysis(selectedDesignId, value);
                          }}
                      >
                        <option value="latest">Latest</option>

                        {bugRuns.map((run) => (
                            <option key={run._id} value={run._id}>
                              {new Date(run.analysis_timestamp).toLocaleString()} - {run.commit_hash}
                            </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              )}

              {!hasAnalysis ? (
                  <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <h2 className="text-2xl font-semibold text-slate-950">
                      No analysis available yet
                    </h2>

                    <p className="mx-auto mt-3 max-w-2xl text-slate-600">
                      This project has been imported, but no metrics have been generated yet.
                    </p>

                    <button
                        className="mt-6 rounded-lg bg-[#34768f] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                        type="button"
                        onClick={runFullAnalysis}
                        disabled={analyzing}
                    >
                      {analyzing ? "Analyzing..." : "Analyze project"}
                    </button>
                  </section>
              ) : (
                  <>
                    <div className="mt-6 overflow-x-auto border-b border-slate-200">
                      <div className="flex min-w-max gap-2">
                        <button
                            className={`rounded-t-md px-4 py-3 text-sm font-semibold transition ${
                                activeTab === "base"
                                    ? "bg-slate-950 text-white"
                                    : "bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                            }`}
                            type="button"
                            onClick={() => setActiveTab("base")}
                        >
                          Base metrics
                        </button>

                        {designAnalysis && (
                            <button
                                className={`rounded-t-md px-4 py-3 text-sm font-semibold transition ${
                                    activeTab === "god"
                                        ? "bg-slate-950 text-white"
                                        : "bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                                }`}
                                type="button"
                                onClick={() => setActiveTab("god")}
                            >
                              God class ML analysis
                            </button>
                        )}

                        {bugAnalysis && (
                            <button
                                className={`rounded-t-md px-4 py-3 text-sm font-semibold transition ${
                                    activeTab === "bugs"
                                        ? "bg-slate-950 text-white"
                                        : "bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                                }`}
                                type="button"
                                onClick={() => setActiveTab("bugs")}
                            >
                              Buggy smell ML analysis
                            </button>
                        )}
                      </div>
                    </div>

                    <section className="mt-6">
                      {activeTab === "base" && <BaseMetricsTab analysis={dashboardData.base} />}
                      {activeTab === "god" && designAnalysis && <GodClassTab analysis={dashboardData.god} />}
                      {activeTab === "bugs" && bugAnalysis && <BugAnalysisTab analysis={dashboardData.bugs} />}
                    </section>

                    <div className="mt-8 flex justify-end">
                      <button
                          className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-[#34768f] hover:text-[#34768f] disabled:cursor-not-allowed disabled:opacity-60"
                          type="button"
                          onClick={runFullAnalysis}
                          disabled={analyzing}
                      >
                        {analyzing ? "Reanalyzing..." : "Reanalyze project"}
                      </button>
                    </div>
                  </>
              )}
            </>
        )}
      </div>
    </main>
  );
}

export default ProjectAnalysis;
