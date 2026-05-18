import { useState } from "react";
import { importRepository } from "../services/apis.js";
import OpenProjectBtn from "./buttons/OpenProjectBtn.jsx";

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
    <section className="mt-6 max-w-5xl rounded-lg border border-slate-200 bg-white p-6">
      <form className="flex flex-col gap-2.5" onSubmit={handleSubmit}>
        <label className="text-sm font-bold text-slate-800" htmlFor="github-url">
          GitHub repository URL
        </label>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input
            className="h-12 min-w-0 rounded-md border border-slate-300 bg-white px-3.5 text-slate-900 outline-none focus-visible:ring-[3px] focus-visible:ring-blue-300 disabled:opacity-55"
            id="github-url"
            type="url"
            value={githubUrl}
            onChange={(event) => setGithubUrl(event.target.value)}
            placeholder="https://github.com/owner/repository"
            disabled={status === "loading"}
            required
          />
          <button
            className="min-h-11 rounded-md bg-blue-600 px-5 font-bold text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-blue-300 disabled:cursor-not-allowed disabled:opacity-55"
            type="submit"
            disabled={status === "loading" || !githubUrl.trim()}
          >
            {status === "loading" ? "Importing..." : "Import"}
          </button>
        </div>
      </form>

      {status === "success" && importedProject && (
        <div className="mt-4 rounded-md border border-slate-200 bg-green-50 p-5">
          <strong className="text-sm font-bold text-green-800">Repository successfully imported</strong>
          <p className="">Repository name: {importedProject.repository_name}</p>
          <p className="">ID: {importedProject.project_id}</p>
          <p className="">GitHub url: {importedProject.github_url}</p>
          <OpenProjectBtn className="mt-4" projectId={importedProject.project_id} />
        </div>
      )}

      {status === "error" && (
        <p className="mt-4 font-bold text-red-700">Repository import failed: {error}</p>
      )}
    </section>
  );
}

export default GitHubImportForm;
