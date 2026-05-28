from pydantic import BaseModel, Field
from datetime import datetime

class RepositoryImportRequest(BaseModel):
    github_url: str = Field(
        ...,            # field is required
        min_length=1,   # cannot be an empty string
        )

class ProjectCreate(BaseModel):
    repository_name: str
    github_url: str
    default_branch: str | None = None
    languages: dict[str, int] = Field(default_factory=dict)
    description: str | None = None
    stars: int = 0
    forks: int = 0
    commits: int = 0
    issues: int = 0
    status: str = "imported"


class ProjectSummary(BaseModel):
    project_id: str
    repository_name: str | None
    github_url: str | None = None
    default_branch: str | None = None
    language: str | None = None
    languages: list[str] = Field(default_factory=list)
    description: str | None = None
    stars: int = 0
    forks: int = 0
    commits: int = 0
    issues: int = 0
    source_path: str
    status: str = "imported"
    created_at: datetime | None = None
    code_index_status: str | None = None
    indexed_code_files: int = 0
    code_index_error: str | None = None
    code_indexed_at: datetime | None = None


class ProjectDetail(ProjectSummary):
    metrics_status: str = "Not analyzed yet"
    commit_history: dict = Field(default_factory=dict)


class ProjectTargets(BaseModel):
    targets: dict[str, float | int] = Field(default_factory=dict)
    updated_at: datetime | None = None
