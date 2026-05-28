from fastapi import APIRouter
from models.project_model import ProjectDetail, ProjectSummary, ProjectTargets, RepositoryImportRequest
from app.services.repository_catalog import get_project, list_projects
from app.services.repository_import import import_public_github_repository
from app.services.benchmark_service import get_project_targets

router = APIRouter(
    prefix="/projects",
    tags=["projects"]
)


@router.get("", response_model=list[ProjectSummary])
async def get_projects():
    return await list_projects()


@router.get("/targets/summary", response_model=ProjectTargets)
async def get_project_target_summary():
    return await get_project_targets()


@router.get("/{project_id}", response_model=ProjectDetail)
async def get_project_details(project_id: str):
    return await get_project(project_id)


@router.post(
    "/import",
    response_model=ProjectSummary,
    status_code=201
)
async def import_github_repository(
    request: RepositoryImportRequest
):
    return await import_public_github_repository(
        request.github_url
    )
