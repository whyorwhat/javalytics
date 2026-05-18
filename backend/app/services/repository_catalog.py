from pathlib import Path
from fastapi import HTTPException
from config import REPOSITORY_ROOT
from schemas import ProjectDetail, ProjectSummary

def list_projects(repository_root: Path = REPOSITORY_ROOT) -> list[ProjectSummary]:
    """
    Retrieve repository list from folders in '/repository'
    # TODO: replace with actual DB
    """
    if not repository_root.exists():
        return []

    projects = []
    for project_dir in sorted(repository_root.iterdir(), key=lambda path: path.name):
        if project_dir.is_dir():
            projects.append(
                ProjectSummary(
                    project_id=project_dir.name,
                    repository_name=None,
                    source_path=str(project_dir),
                )
            )

    return projects


def get_project(project_id: str, repository_root: Path = REPOSITORY_ROOT) -> ProjectDetail:
    project_dir = repository_root / project_id

    if not project_dir.exists() or not project_dir.is_dir():
        raise HTTPException(status_code=404, detail="Project not found.")

    return ProjectDetail(
        project_id=project_id,
        repository_name=None,
        source_path=str(project_dir),
    )
