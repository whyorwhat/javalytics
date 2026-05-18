from pydantic import BaseModel, Field


class RepositoryImportRequest(BaseModel):
    github_url: str = Field(
        ...,            # field is required
        min_length=1,   # cannot be an empty string
        )


class RepositoryImportResponse(BaseModel):
    """
    Response object to frontend
    """
    project_id: str
    repository_name: str
    github_url: str
    source_path: str


class ProjectSummary(BaseModel):
    # TODO: align with MongoDB. It should be similar to RepositoryImportResponse but with more metadata (commits, stars, etc.). used in Project.jsx
    project_id: str
    repository_name: str | None
    source_path: str


class ProjectDetail(ProjectSummary):
    metrics_status: str = "Not analyzed yet"
