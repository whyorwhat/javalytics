import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import GitHubImportForm from "../components/GitHubImportForm";
import ProjectList from "../components/ProjectList";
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
    let ignore = false;

    getProjects()
      .then((data) => {
        if (!ignore) {
          setProjects(data);
          setStatus("success");
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message);
          setStatus("error");
        }
      });

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-9 text-slate-900 sm:px-10 lg:px-20 lg:py-14">
      <section className="mb-8 max-w-4xl">
        <div>
          <h1 className="text-4xl font-bold leading-none text-slate-950 sm:text-6xl lg:text-7xl">
            Javalytics
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600">
            Import a public GitHub repository
          </p>
        </div>
      </section>

      <GitHubImportForm
        onImported={(project) => {
          loadProjects(false);
          navigate(`/projects/${project.project_id}/analysis`);
        }}
      />
      <ProjectList error={error} loading={status === "loading"} projects={projects} />
    </main>
  );
}

export default Home;
