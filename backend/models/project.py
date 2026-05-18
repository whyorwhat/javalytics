from pydantic import BaseModel
from typing import List, Optional

class Project(BaseModel):
    project_name: str
    github_url: str
    default_branch: str = "main"
    language: str = "Java"
    tags: Optional[List[str]] = []
    status: str = "pending"