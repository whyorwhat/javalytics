from fastapi import APIRouter
from services.analysis_service import get_latest_analysis, list_analyses, get_analysis_by_id
from services.analysis_service_csv import run_analysis_from_csv
from models.analysis_model import StartAnalysisRequest

router = APIRouter(
    prefix="/analysis",
    tags=["analysis"]
)

@router.post("/start")
async def start_analysis(data: StartAnalysisRequest):
    analysis_id = await run_analysis_from_csv(data)
    return {"analysis_id": analysis_id}


@router.get("/{project_id}/{analysis_type}/latest")
async def read_latest_analysis(project_id: str, analysis_type: str):
    return await get_latest_analysis(project_id, analysis_type)


@router.get("/{project_id}/{analysis_type}/runs")
async def read_analysis_runs(project_id: str, analysis_type: str):
    return await list_analyses(project_id, analysis_type)


@router.get("/{project_id}/{analysis_type}/{analysis_id}")
async def read_analysis_by_id(project_id: str, analysis_type: str, analysis_id: str):
    return await get_analysis_by_id(project_id, analysis_type, analysis_id)