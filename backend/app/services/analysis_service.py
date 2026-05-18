from database.mongodb import analyses_collection
from datetime import datetime, timezone

async def save_analysis(project_id, analysis_data):

    analysis_document = {
        "project_id": project_id,
        "analysis_timestamp": datetime.now(timezone.utc),
        **analysis_data
    }

    result = await analyses_collection.insert_one(analysis_document)

    return str(result.inserted_id)