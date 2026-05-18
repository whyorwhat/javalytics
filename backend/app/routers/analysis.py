from fastapi import APIRouter
from database.mongodb import analyses_collection

router = APIRouter(
    prefix="/analysis",
    tags=["analysis"]
)

@router.get("/{project_id}")
async def get_latest_analysis(project_id: str):

    analysis = await analyses_collection.find_one(
        {"project_id": project_id},
        sort=[("analysis_timestamp", -1)]
    )

    analysis["_id"] = str(analysis["_id"])

    return analysis