from database.mongodb import projects_collection
from datetime import datetime, timezone

async def create_project(data):

    project = {
        "project_name": data.project_name,
        "github_url": data.github_url,
        "default_branch": data.default_branch,
        "language": data.language,
        "created_at": datetime.now(timezone.utc),
        "status": "pending"
    }

    result = await projects_collection.insert_one(project)

    return str(result.inserted_id)