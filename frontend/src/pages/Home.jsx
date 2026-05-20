import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import GitHubImportForm from "../components/home/GitHubImportForm.jsx";
import ProjectList from "../components/home/ProjectList.jsx";
import { getProjects } from "../services/apis.js";

function Home() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);

  async function loadProjects(showLoading = true) {
    if (showLoading) {
      setStatus("loading");
    }

    setError(null);

    try {
      const data = await getProjects();
      setProjects(data);
      setStatus("success");
    } catch (err) {
      setError(err.message);
      setStatus("error");
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  return (
      <div className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
        <section className="mb-10">
          <h1 className="text-4xl font-bold tracking-tight text-slate-950">
            Dashboard
          </h1>

          <p className="mt-3 max-w-3xl text-lg text-slate-600">
            Import public GitHub repositories and explore generated software
            quality metrics, quality smells, god classes, bug prediction, and visualizations.
          </p>
        </section>

        <div className="space-y-6">
          <GitHubImportForm
              onImported={(project) => {
                loadProjects(false);
                navigate(`/projects/${project.project_id}/analysis`);
              }}
          />

          <ProjectList
              error={error}
              loading={status === "loading"}
              projects={projects}
          />
        </div>
      </div>
  );
}

export default Home;