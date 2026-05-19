function normalizeLanguages(languages, primaryLanguage) {
  if (Array.isArray(languages)) {
    return languages;
  }

  if (languages && typeof languages === "object") {
    return Object.keys(languages);
  }

  return primaryLanguage ? [primaryLanguage] : [];
}

function formatNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString() : "0";
}

function ProjectMetadata({ project }) {
  const languages = normalizeLanguages(project.languages, project.language);

  return (
    <div className="grid gap-4">
      {project.description && (
        <p className="max-w-3xl text-sm leading-6 text-slate-700">{project.description}</p>
      )}

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-md border border-slate-200 bg-white p-4">
          <dt className="text-xs font-bold uppercase text-slate-500">Default branch</dt>
          <dd className="mt-1 break-all text-base font-bold text-slate-950">
            {project.default_branch || "Unknown"}
          </dd>
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-4">
          <dt className="text-xs font-bold uppercase text-slate-500">Stars</dt>
          <dd className="mt-1 text-base font-bold text-slate-950">
            {formatNumber(project.stars)}
          </dd>
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-4">
          <dt className="text-xs font-bold uppercase text-slate-500">Forks</dt>
          <dd className="mt-1 text-base font-bold text-slate-950">
            {formatNumber(project.forks)}
          </dd>
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-4">
          <dt className="text-xs font-bold uppercase text-slate-500">Commits</dt>
          <dd className="mt-1 text-base font-bold text-slate-950">
            {formatNumber(project.commits)}
          </dd>
        </div>
        <div className="rounded-md border border-slate-200 bg-white p-4">
          <dt className="text-xs font-bold uppercase text-slate-500">Issues</dt>
          <dd className="mt-1 text-base font-bold text-slate-950">
            {formatNumber(project.issues)}
          </dd>
        </div>
      </dl>

      {languages.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {languages.map((language) => (
            <span
              className="rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700"
              key={language}
            >
              {language}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default ProjectMetadata;
