function formatDate(date) {
    if (!date) return "Unknown";
    return new Date(date).toLocaleString();
}

function ProjectInfo({ project, designAnalysis, bugAnalysis }) {
    const latestAnalysisDate =
        designAnalysis?.created_at ||
        bugAnalysis?.created_at ||
        designAnalysis?.updated_at ||
        bugAnalysis?.updated_at;

    return (
        <div className="grid gap-4 mt-2">
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {/* Created at */}
                <div className="rounded-md border border-slate-200 bg-white p-4">
                    <dt className="text-xs font-bold uppercase text-slate-500">
                        Imported at
                    </dt>
                    <dd className="mt-1 text-base font-bold text-slate-950">
                        {formatDate(project.created_at)}
                    </dd>
                </div>

                {/* last analysis */}
                <div className="rounded-md border border-slate-200 bg-white p-4">
                    <dt className="text-xs font-bold uppercase text-slate-500">
                        Latest analysis
                    </dt>
                    <dd className="mt-1 text-base font-bold text-slate-950">
                        {formatDate(latestAnalysisDate)}
                    </dd>
                </div>

                {/* Project ID */}
                <div className="rounded-md border border-slate-200 bg-white p-4">
                    <dt className="text-xs font-bold uppercase text-slate-500">
                        Project ID
                    </dt>
                    <dd className="mt-1 break-all text-base font-bold text-slate-950">
                        {project.project_id}
                    </dd>
                </div>

                {/* Status */}
                <div className="rounded-md border border-slate-200 bg-white p-4">
                    <dt className="text-xs font-bold uppercase text-slate-500">
                       Status
                    </dt>
                    <dd className="mt-1 text-base font-bold text-slate-950">
                        {project.metrics_status || "Unknown"}
                    </dd>
                </div>
            </dl>
        </div>
    );
}

export default ProjectInfo;