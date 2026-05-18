from fastapi import APIRouter
from schemas import RepositoryImportRequest, RepositoryImportResponse
from services.repository_import import import_public_github_repository

router = APIRouter(prefix="/projects", tags=["projects"])

@router.post("/import", response_model=RepositoryImportResponse, status_code=201)
def import_github_repository(request: RepositoryImportRequest):
    return import_public_github_repository(request.github_url)
