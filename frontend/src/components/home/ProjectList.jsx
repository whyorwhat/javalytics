import OpenProjectBtn from "../buttons/OpenProjectBtn.jsx";
import {FolderKanban} from "lucide-react";

function formatDate(date) {
    if (!date) {
        // Some older project rows were saved before timestamps were added.
        return "unknown date";
    }

    return new Date(date).toLocaleString();
}

function ProjectList({ error, loading, projects }) {
    return (
        <section className="w-full rounded-2xl border border-cyan-100 bg-white p-6 shadow-sm shadow-cyan-900/5">
            <div className="mb-6 flex items-center gap-3">
                <div className="rounded-xl bg-indigo-50 p-3">
                    <FolderKanban className="h-6 w-6 text-indigo-700" />
                </div>

                <div>
                    <h2 className="text-xl font-semibold text-slate-950">
                        Projects
                    </h2>

                    <p className="text-sm text-slate-500">
                        {projects.length} imported repositories
                    </p>
                </div>
            </div>

            {loading && <p className="text-slate-600">Loading projects...</p>}

            {error && (
                <p className="font-medium text-red-700">
                    Could not load projects: {error}
                </p>
            )}

            {!loading && !error && projects.length === 0 && (
                <p className="text-slate-600">No imported projects yet.</p>
            )}

            {!loading && !error && projects.length > 0 && (
                <div className="grid gap-4">
                    {projects.map((project) => (
                        // Keep each project card small: details live in the analysis page.
                        <article
                            key={project.project_id}
                            className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-gradient-to-r from-white to-cyan-50/40 p-5 sm:flex-row sm:items-center sm:justify-between"
                        >
                            <div className="min-w-0">
                                <div className="mb-2 flex min-w-0 flex-wrap items-center gap-3">
                                    <h3 className="min-w-0 truncate text-lg font-semibold text-slate-950">
                                        {project.repository_name || project.project_id}
                                    </h3>

                                    <span className="rounded-full bg-[#34768f]/10 px-3 py-1 text-xs font-semibold text-[#34768f]">
                                        {project.status || "Imported"}
                                    </span>
                                </div>

                                <p className="text-sm text-slate-500">
                                    Imported at {formatDate(project.created_at)}
                                </p>
                            </div>

                            <OpenProjectBtn projectId={project.project_id} />
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}

export default ProjectList;
