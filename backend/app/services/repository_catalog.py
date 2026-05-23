from pathlib import Path
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException
from app.config import REPOSITORY_ROOT
from database.mongodb import projects_collection
from models.project_model import ProjectDetail, ProjectSummary


def project_document_to_summary(project: dict, repository_root: Path = REPOSITORY_ROOT) -> ProjectSummary:
    project_id = str(project["_id"])
    languages = project.get("languages") or {}

    # Keep Mongo documents in one shape and API responses in another.
    return ProjectSummary(
        project_id=project_id,
        repository_name=project.get("repository_name"),
        github_url=project.get("github_url"),
        default_branch=project.get("default_branch"),
        languages=list(languages.keys()) if isinstance(languages, dict) else languages,
        description=project.get("description"),
        stars=project.get("stars", 0),
        forks=project.get("forks", 0),
        commits=project.get("commits", 0),
        issues=project.get("issues", 0),
        source_path=str(repository_root / project_id),
        status=project.get("status", "imported"),
        created_at=project.get("created_at"),
    )


async def list_projects(repository_root: Path = REPOSITORY_ROOT) -> list[ProjectSummary]:
    # Newest imports first makes the dashboard feel more natural after importing.
    cursor = projects_collection.find({}).sort("created_at", -1)
    return [
        project_document_to_summary(project, repository_root)
        async for project in cursor
    ]


async def get_project(project_id: str, repository_root: Path = REPOSITORY_ROOT) -> ProjectDetail:
    try:
        # Invalid ObjectIds are treated the same as unknown projects.
        object_id = ObjectId(project_id)
    except InvalidId as exc:
        raise HTTPException(status_code=404, detail="Project not found.") from exc

    project = await projects_collection.find_one({"_id": object_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    return ProjectDetail(
        **project_document_to_summary(project, repository_root).model_dump(),
        metrics_status=project.get("metrics_status", "not_analyzed"),
        commit_history=project.get("commit_history") or {},
    )
