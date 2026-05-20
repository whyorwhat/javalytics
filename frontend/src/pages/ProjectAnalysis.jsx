import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import BackBtn from "../components/buttons/BackBtn.jsx";
import {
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

const tabs = [
  { id: "base", label: "Base metrics" },
  { id: "god", label: "God class ML analysis" },
  { id: "bugs", label: "Buggy smell ML analysis" },
];

async function ensureAnalysis(projectId, analysisType, commitHash) {
  try {
    return await getLatestAnalysis(projectId, analysisType);
  } catch (error) {
    if (!String(error.message).includes("Analysis not found")) {
      throw error;
    }
  }

  try {
    await startAnalysis(projectId, analysisType, commitHash);
  } catch (error) {
    if (!String(error.message).includes("already been analyzed")) {
      throw error;
    }
  }

  return getLatestAnalysis(projectId, analysisType);
}

function ProjectAnalysis() {
  const { projectId } = useParams();
  const [activeTab, setActiveTab] = useState("base");
  const [project, setProject] = useState(null);
  const [designAnalysis, setDesignAnalysis] = useState(null);
  const [bugAnalysis, setBugAnalysis] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      setStatus("loading");
      setError(null);

      try {
        const projectData = await getProject(projectId);
        const commitHash = projectData.default_branch || "latest";
        const [designData, bugData] = await Promise.all([
          ensureAnalysis(projectId, "design_smells", commitHash),
          ensureAnalysis(projectId, "bug_prediction", commitHash),
        ]);

        if (!ignore) {
          setProject(projectData);
          setDesignAnalysis(designData);
          setBugAnalysis(bugData);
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
                <p className="text-sm font-semibold uppercase text-slate-500">
                  Repository information from GitHub
                </p>

                <ProjectGitHubMetadata project={project} />
              </section>

              <div className="mt-6 overflow-x-auto border-b border-slate-200">
                <div className="flex min-w-max gap-2">
                  {tabs.map((tab) => (
                      <button
                          className={`rounded-t-md px-4 py-3 text-sm font-semibold transition ${
                              activeTab === tab.id
                                  ? "bg-slate-950 text-white"
                                  : "bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                          }`}
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                      >
                        {tab.label}
                      </button>
                  ))}
                </div>
              </div>

              <section className="mt-6">
                {activeTab === "base" && <BaseMetricsTab analysis={dashboardData.base} />}
                {activeTab === "god" && <GodClassTab analysis={dashboardData.god} />}
                {activeTab === "bugs" && <BugAnalysisTab analysis={dashboardData.bugs} />}
              </section>
            </>
        )}
      </div>
    </main>
  );
}

export default ProjectAnalysis;
