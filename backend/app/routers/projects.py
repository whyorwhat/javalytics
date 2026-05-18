from fastapi import APIRouter
from schemas import ProjectDetail, ProjectSummary, RepositoryImportRequest, RepositoryImportResponse
from services.repository_catalog import get_project, list_projects
from services.repository_import import import_public_github_repository
"""
router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[ProjectSummary])
def get_projects():
    return list_projects()


@router.get("/{project_id}", response_model=ProjectDetail)
def get_project_details(project_id: str):
    return get_project(project_id)


@router.post("/import", response_model=RepositoryImportResponse, status_code=201)
def import_github_repository(request: RepositoryImportRequest):
    return import_public_github_repository(request.github_url)
"""
from services.repository_catalog import (
    get_project,
    list_projects
)

from services.repository_import import (
    import_public_github_repository
)

router = APIRouter(
    prefix="/projects",
    tags=["projects"]
)


@router.get("", response_model=list[ProjectSummary])
async def get_projects():
    return await list_projects()


@router.get("/{project_id}", response_model=ProjectDetail)
async def get_project_details(project_id: str):
    return await get_project(project_id)


@router.post(
    "/import",
    response_model=RepositoryImportResponse,
    status_code=201
)
async def import_github_repository(
    request: RepositoryImportRequest
):
    return await import_public_github_repository(
        request.github_url
    )