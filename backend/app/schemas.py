from pydantic import BaseModel, Field


class RepositoryImportRequest(BaseModel):
    github_url: str = Field(
        ...,            # field is required
        min_length=1,   # cannot be an empty string
        )


class RepositoryImportResponse(BaseModel):
    project_id: str
    repository_name: str
    github_url: str
    source_path: str
