import { ExternalLink } from "lucide-react";

function normalizeLanguages(languages, primaryLanguage) {
  // GitHub language data may arrive as an array or as an object keyed by name.
  if (Array.isArray(languages)) return languages;

  if (languages && typeof languages === "object") {
    return Object.keys(languages);
  }

  return primaryLanguage ? [primaryLanguage] : [];
}

function formatNumber(value) {
  // Bad or missing GitHub numbers should not leak as NaN in the UI.
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString() : "0";
}

function ProjectGitHubMetadata({ project }) {
  const languages = normalizeLanguages(project.languages, project.language);

  return (
      <div className="grid gap-4 mt-2 ">
          {/* Description */}
          {project.description ? (
              <p className="max-w-3xl text-sm text-slate-700">
                {project.description}
              </p>
          ) : (
              <p className="text-sm text-slate-500">
                No repository description available.
              </p>
          )}

        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Branch */}
          <div className="rounded-md border border-slate-200 bg-white p-4">
            <dt className="text-xs font-bold uppercase text-slate-500">Default branch</dt>
            <dd className="mt-1 break-all text-base font-bold text-slate-950">
              {project.default_branch || "Unknown"}
            </dd>
          </div>

          {/* Stars */}
          <div className="rounded-md border border-slate-200 bg-white p-4">
            <dt className="text-xs font-bold uppercase text-slate-500">Stars</dt>
            <dd className="mt-1 text-base font-bold text-slate-950">
              {formatNumber(project.stars)}
            </dd>
          </div>

          {/* Forks */}
          <div className="rounded-md border border-slate-200 bg-white p-4">
            <dt className="text-xs font-bold uppercase text-slate-500">Forks</dt>
            <dd className="mt-1 text-base font-bold text-slate-950">
              {formatNumber(project.forks)}
            </dd>
          </div>

          {/* Commits */}
          <div className="rounded-md border border-slate-200 bg-white p-4">
            <dt className="text-xs font-bold uppercase text-slate-500">Commits</dt>
            <dd className="mt-1 text-base font-bold text-slate-950">
              {formatNumber(project.commits)}
            </dd>
          </div>

          {/* Issues */}
          <div className="rounded-md border border-slate-200 bg-white p-4">
            <dt className="text-xs font-bold uppercase text-slate-500">Issues</dt>
            <dd className="mt-1 text-base font-bold text-slate-950">
              {formatNumber(project.issues)}
            </dd>
          </div>
        </dl>

        {/* Lanugages */}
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

        {/* GitHub URL */}
        <div>
          {project.github_url && (
              <a
                  className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#34768f] hover:text-[#34768f]"
                  href={project.github_url}
                  target="_blank"
                  rel="noreferrer"
              >
                GitHub
                <ExternalLink className="h-4 w-4" />
              </a>
          )}
        </div>
      </div>
  );
}

export default ProjectGitHubMetadata;
