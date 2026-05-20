import { useState } from "react";
import { BarChart3, Import } from "lucide-react";
import { importRepository } from "../../services/apis.js";
import OpenDashboardBtn from "../buttons/OpenDashboardBtn.jsx";

function GitHubImportForm({ onImported }) {
  const [githubUrl, setGithubUrl] = useState("");
  const [status, setStatus] = useState("wait");
  const [importedProject, setImportedProject] = useState(null);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();

    setStatus("loading");
    setImportedProject(null);
    setError(null);

    try {
      const data = await importRepository(githubUrl);

      setImportedProject(data);
      setStatus("success");

      onImported?.(data);
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl bg-slate-100 p-3">
            <Import className="h-6 w-6 text-slate-700" />
          </div>

          <div>
            <h2 className="text-xl font-semibold text-slate-950">
              Import repository
            </h2>

            <p className="text-sm text-slate-500">
              Import a public GitHub repository that you want to analyze
            </p>
          </div>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <input
              className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-900 transition focus:border-[#34768f]"
              type="url"
              value={githubUrl}
              onChange={(event) => setGithubUrl(event.target.value)}
              placeholder="https://github.com/owner/repository"
              disabled={status === "loading"}
              required
          />

          <button
              className="h-12 w-full rounded-xl bg-[#34768f] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              type="submit"
              disabled={status === "loading" || !githubUrl.trim()}
          >
            {status === "loading" ? "Importing repository..." : "Import repository"}
          </button>
        </form>

        {status === "success" && importedProject && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="font-semibold text-emerald-800">
                {importedProject.repository_name} imported successfully
              </p>

              <OpenDashboardBtn
                  className="mt-4 w-full justify-center p-3"
                  icon={BarChart3}
                  text="Open analysis dashboard"
                  to={`/projects/${importedProject.project_id}/analysis`}
              />
            </div>
        )}

        {status === "error" && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
              Repository import failed: {error}
            </div>
        )}
      </section>
  );
}

export default GitHubImportForm;