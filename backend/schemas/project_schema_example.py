from pydantic import BaseModel
from datetime import datetime
from typing import Optional

# Check status?

class RepositoryImportRequest(BaseModel):
    github_url: str

class RepositoryImportResponse(BaseModel):
    project_id: str
    message: str

class ProjectSummary(BaseModel):
    id: str
    project_name: str
    github_url: str
    last_analysis_date: Optional[datetime]
    total_classes: Optional[int]
    total_packages: Optional[int]

class ProjectDetail(BaseModel):
    id: str
    project_name: str
    github_url: str
    default_branch: str
    created_at: datetime
    total_analyses: int