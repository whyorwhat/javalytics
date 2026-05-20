const backendUrl = import.meta.env.VITE_BACKEND_URL ?? "http://127.0.0.1:8000";

async function parseJsonResponse(response) {
  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.detail || `HTTP ${response.status}`);
    error.status = response.status;
    error.detail = data.detail;
    throw error;
  }

  return data;
}

async function request(path, options = {}) {
  const response = await fetch(`${backendUrl}${path}`, options);
  return parseJsonResponse(response);
}

function normalizeGitHubUrl(value) {
  try {
    const url = new URL(value.trim());
    const pathParts = url.pathname
      .replace(/\.git$/, "")
      .split("/")
      .filter(Boolean);

    if (url.hostname.toLowerCase() !== "github.com" || pathParts.length < 2) {
      return value.trim().replace(/\/$/, "");
    }

    return `https://github.com/${pathParts[0]}/${pathParts[1]}`;
  } catch {
    return value.trim().replace(/\/$/, "");
  }
}

function repositoryNameFromUrl(value) {
  const normalized = normalizeGitHubUrl(value);
  try {
    const url = new URL(normalized);
    return url.pathname.split("/").filter(Boolean).slice(0, 2).join("/");
  } catch {
    return "";
  }
}

export async function importRepository(githubUrl) {
  try {
    return await request("/projects/import", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ github_url: githubUrl.trim() }),
    });
  } catch (error) {
    if (error.status !== 409 || !String(error.detail).includes("already been imported")) {
      throw error;
    }

    const projects = await getProjects();
    const normalizedUrl = normalizeGitHubUrl(githubUrl);
    const repositoryName = repositoryNameFromUrl(githubUrl).toLowerCase();

    const existingProject = projects.find((project) => {
      const projectUrl = normalizeGitHubUrl(project.github_url ?? "");
      const projectName = String(project.repository_name ?? "").toLowerCase();

      return projectUrl === normalizedUrl || projectName === repositoryName;
    });

    if (existingProject) {
      return existingProject;
    }

    throw error;
  }
}

export async function getProjects() {
  return request("/projects");
}

export async function getProject(projectId) {
  return request(`/projects/${projectId}`);
}

export async function startAnalysis(projectId, analysisType, commitHash = "latest") {

  return request("/analysis/start", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      project_id: projectId,
      commit_hash: commitHash,
      analysis_type: analysisType,
    }),
  });
}

export async function getLatestAnalysis(projectId, analysisType) {
  return request(`/analysis/${projectId}/${analysisType}/latest`);
}

export async function getAnalysisRuns(projectId, analysisType) {
  return request(`/analysis/${projectId}/${analysisType}/runs`);
}

export async function getAnalysisById(projectId, analysisType, analysisId) {
  return request(`/analysis/${projectId}/${analysisType}/${analysisId}`);
}
