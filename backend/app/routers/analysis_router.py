from fastapi import APIRouter
from app.services.analysis_service import get_latest_analysis
from app.services.analysis_service_csv import run_analysis_from_csv
from models.analysis_model import StartAnalysisRequest

router = APIRouter(
    prefix="/analysis",
    tags=["analysis"]
)

@router.post("/start")
async def start_analysis(data: StartAnalysisRequest):
    analysis_id = await run_analysis_from_csv(data)
    return {"analysis_id": analysis_id}


@router.get("/{project_id}/{analysis_type}")
async def read_latest_analysis(project_id: str, analysis_type: str):
    return await get_latest_analysis(project_id, analysis_type)
