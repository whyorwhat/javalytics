from fastapi import APIRouter, Query

from app.services.repository_browser_service import (
    list_directory,
    read_file,
    search_code,
)

router = APIRouter(
    prefix="/projects/{project_id}/repository",
    tags=["repository"],
)


@router.get("/tree")
async def get_repository_tree(project_id: str, path: str = ""):
    return list_directory(project_id, path)


@router.get("/files")
async def get_file(project_id: str, path: str = Query(..., min_length=1)):
    return read_file(project_id, path)


@router.get("/search")
async def search_repository(project_id: str, q: str = Query(..., min_length=1), limit: int = 25):
    return search_code(project_id, q, limit)
