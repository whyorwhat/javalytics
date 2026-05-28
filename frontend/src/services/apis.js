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
    const response = await fetch(`${backendUrl}/projects/import`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ github_url: githubUrl.trim() }),
    });

    return await parseJsonResponse(response);
  } catch (error) {
    if (error.status !== 409 || !String(error.detail).includes("already been imported")) {
      throw error;
    }

    // Duplicate imports are friendly in the UI: if the backend says "already
    // here", find the existing row and continue as if the import just worked.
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
  const response = await fetch(`${backendUrl}/projects`);
  return parseJsonResponse(response);
}

export async function getProject(projectId) {
  const response = await fetch(`${backendUrl}/projects/${projectId}`);
  return parseJsonResponse(response);
}

export async function getProjectTargets() {
  const response = await fetch(`${backendUrl}/projects/targets/summary`);
  return parseJsonResponse(response);
}

export async function startAnalysis(projectId, analysisType, commitHash = "latest") {
  const response = await fetch(`${backendUrl}/analysis/start`, {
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

  return parseJsonResponse(response);
}

export async function startAnalysisIfNeeded(projectId, analysisType, commitHash = "latest") {
  try {
    return await startAnalysis(projectId, analysisType, commitHash);
  } catch (error) {
    if (error.status === 409 && String(error.detail).includes("already been analyzed")) {
      return null;
    }

    throw error;
  }
}

export async function runProjectAnalyses(project) {
  const commitHash = project.default_branch || "latest";

  // Fire both dashboard analyses together. They write different analysis types,
  // so there is no reason to make the user wait for them one by one.
  await Promise.all([
    startAnalysisIfNeeded(project.project_id, "design_smells", commitHash),
    startAnalysisIfNeeded(project.project_id, "bug_prediction", commitHash),
  ]);
}

export async function getLatestAnalysis(projectId, analysisType) {
  const response = await fetch(`${backendUrl}/analysis/${projectId}/${analysisType}`);
  return parseJsonResponse(response);
}

export async function backendHealth() {
  const response = await fetch(`${backendUrl}/health`);
  return parseJsonResponse(response);
}

export async function getRepositoryTree(projectId, path = "") {
  const params = new URLSearchParams();
  if (path) {
    params.set("path", path);
  }

  const response = await fetch(`${backendUrl}/projects/${projectId}/repository/tree?${params}`);
  return parseJsonResponse(response);
}

export async function getRepositoryFile(projectId, path) {
  const params = new URLSearchParams({ path });
  const response = await fetch(`${backendUrl}/projects/${projectId}/repository/files?${params}`);
  return parseJsonResponse(response);
}

export async function searchRepository(projectId, query, limit = 25) {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  const response = await fetch(`${backendUrl}/projects/${projectId}/repository/search?${params}`);
  return parseJsonResponse(response);
}
