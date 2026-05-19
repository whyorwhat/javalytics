from pydantic import BaseModel, Field
from typing import Dict, List, Optional

class Project(BaseModel):
    project_name: str
    github_url: str
    default_branch: str = "main"
    languages: Dict[str, int] = Field(default_factory=dict)
    description: Optional[str] = None
    stars: int = 0
    forks: int = 0
    commits: int = 0
    issues: int = 0
    tags: List[str] = Field(default_factory=list)
    status: str = "pending"
