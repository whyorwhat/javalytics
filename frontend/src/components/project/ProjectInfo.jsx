function formatDate(date) {
    if (!date) return "Unknown";
    return new Date(date).toLocaleString();
}

function formatStatus(status) {
    return String(status || "unknown").replaceAll("_", " ");
}

function ProjectInfo({ project, designAnalysis, bugAnalysis }) {
    // Either analysis can be the newest one, depending on what the user ran last.
    const latestAnalysisDate =
        designAnalysis?.analysis_timestamp ||
        bugAnalysis?.analysis_timestamp ||
        designAnalysis?.updated_at ||
        bugAnalysis?.updated_at ||
        designAnalysis?.created_at ||
        bugAnalysis?.created_at;
    // If at least one analysis exists, the project is useful to open.
    const hasAnalysis = Boolean(designAnalysis || bugAnalysis);
    const status = hasAnalysis ? "analyzed" : project.metrics_status;

    return (
        <div className="grid gap-4 mt-2">
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {/* Created at */}
                <div className="rounded-md border border-cyan-100 bg-white p-4 shadow-sm shadow-cyan-900/5">
                    <dt className="text-xs font-bold uppercase text-slate-500">
                        Imported at
                    </dt>
                    <dd className="mt-1 text-base font-bold text-slate-950">
                        {formatDate(project.created_at)}
                    </dd>
                </div>

                {/* last analysis */}
                <div className="rounded-md border border-indigo-100 bg-white p-4 shadow-sm shadow-indigo-900/5">
                    <dt className="text-xs font-bold uppercase text-slate-500">
                        Latest analysis
                    </dt>
                    <dd className="mt-1 text-base font-bold text-slate-950">
                        {formatDate(latestAnalysisDate)}
                    </dd>
                </div>

                {/* Project ID */}
                <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/5">
                    <dt className="text-xs font-bold uppercase text-slate-500">
                        Project ID
                    </dt>
                    <dd className="mt-1 break-all text-base font-bold text-slate-950">
                        {project.project_id}
                    </dd>
                </div>

                {/* Status */}
                <div className="rounded-md border border-emerald-100 bg-white p-4 shadow-sm shadow-emerald-900/5">
                    <dt className="text-xs font-bold uppercase text-slate-500">
                       Status
                    </dt>
                    <dd className="mt-1 text-base font-bold capitalize text-slate-950">
                        {formatStatus(status)}
                    </dd>
                </div>
            </dl>
        </div>
    );
}

export default ProjectInfo;
