const backendUrl = import.meta.env.VITE_BACKEND_URL ?? "http://127.0.0.1:8000";

async function parseJsonResponse(response) {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || `HTTP ${response.status}`);
  }

  return data;
}

export async function importRepository(githubUrl) {
  const response = await fetch(`${backendUrl}/projects/import`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ github_url: githubUrl.trim() }),
  });

  return parseJsonResponse(response);
}

export async function getProjects() {
  const response = await fetch(`${backendUrl}/projects`);
  return parseJsonResponse(response);
}

export async function getProject(projectId) {
  const response = await fetch(`${backendUrl}/projects/${projectId}`);
  return parseJsonResponse(response);
}

export async function backendHealth() {
  const response = await fetch(`${backendUrl}/health`);
  return parseJsonResponse(response);
}
