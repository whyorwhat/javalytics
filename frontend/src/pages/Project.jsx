import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Bug, Pyramid } from "lucide-react";
import { getProject } from "../services/apis.js";
import BackBtn from "../components/buttons/BackBtn.jsx";
import OpenDashboardBtn from "../components/buttons/OpenDashboardBtn.jsx";

function Project() {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadProject() {
      setStatus("loading");
      setError(null);

      try {
        const data = await getProject(projectId);
        setProject(data);
        setStatus("success");
      } catch (err) {
        setError(err.message);
        setStatus("error");
      }
    }

    loadProject();
  }, [projectId]);

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-9 text-slate-900 sm:px-10 lg:px-20 lg:py-14">
      <BackBtn text="Back to home" to="/" />

      <section className="mt-6 max-w-5xl rounded-lg border border-slate-200 bg-white p-6">
        <p className="mb-2 text-sm font-bold uppercase text-slate-500">Project</p>
        <h1 className="break-all text-3xl font-bold text-slate-950 sm:text-5xl">
          {project?.repository_name || projectId}
        </h1>

        {status === "loading" && <p className="mt-5 text-slate-600">Loading project...</p>}

        {status === "error" && (
          <p className="mt-5 font-bold text-red-700">Could not load project: {error}</p>
        )}

        {status === "success" && project && (
          <>
            <dl className="mt-6 grid gap-4 rounded-md border border-slate-200 bg-slate-50 p-5">
              <div className="grid gap-1">
                <dt className="font-bold text-slate-500">Project ID</dt>
                <dd className="m-0 break-all">{project.project_id}</dd>
              </div>
              <div className="grid gap-1">
                <dt className="font-bold text-slate-500">Analysis status</dt>
                <dd className="m-0">{project.metrics_status}</dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <OpenDashboardBtn
                  text="Design smells"
                  icon={Pyramid}
                  to={`/projects/${project.project_id}/design-smells`}
              />
              <OpenDashboardBtn
                  text="Bugs probability"
                  icon={Bug}
                  to={`/projects/${project.project_id}/bugs-probability`}
              />
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default Project;
