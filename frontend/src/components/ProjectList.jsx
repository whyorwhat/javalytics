import ProjectMetadata from "./ProjectMetadata.jsx";
import OpenProjectBtn from "./buttons/OpenProjectBtn.jsx";

function hasMetadata(project) {
  const hasLanguages = Array.isArray(project.languages)
    ? project.languages.length > 0
    : Boolean(project.languages && Object.keys(project.languages).length > 0);

  return Boolean(
    project.description ||
      project.default_branch ||
      project.language ||
      hasLanguages ||
      project.stars ||
      project.forks ||
      project.commits ||
      project.issues,
  );
}

function ProjectList({ error, loading, projects }) {
  return (
    <section className="mt-6 max-w-5xl rounded-lg border border-slate-200 bg-white p-6">
      <div className="mb-4">
        <h2 className="text-xl font-bold text-slate-950">Existing projects</h2>
      </div>

      {loading && <p className="text-slate-600">Loading projects...</p>}

      {error && <p className="font-bold text-red-700">Could not load projects: {error}</p>}

      {!loading && !error && projects.length === 0 && (
        <p className="text-slate-600">No imported projects yet.</p>
      )}

      {!loading && !error && projects.length > 0 && (
        <ul className="grid gap-3">
          {projects.map((project) => (
            <li
              className="flex flex-col gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between"
              key={project.project_id}
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-950">
                  {project.repository_name || project.project_id}
                </p>
                {hasMetadata(project) && (
                  <div className="mt-3">
                    <ProjectMetadata project={project} />
                  </div>
                )}
              </div>
              <OpenProjectBtn projectId={project.project_id} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default ProjectList;
