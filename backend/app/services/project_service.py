from database.mongodb import projects_collection
from datetime import datetime, timezone
from bson import ObjectId
from models.project_model import ProjectCreate


async def create_project(data: ProjectCreate):
    project = {
        "repository_name": data.repository_name,
        "github_url": data.github_url,
        "default_branch": data.default_branch,
        "languages": data.languages,
        "description": data.description,
        "stars": data.stars,
        "forks": data.forks,
        "commits": data.commits,
        "issues": data.issues,
        "created_at": datetime.now(timezone.utc),
        "status": data.status,
        "metrics_status": "not_analyzed",
    }

    result = await projects_collection.insert_one(project)

    return str(result.inserted_id)


async def delete_project(project_id: str):
    await projects_collection.delete_one({"_id": ObjectId(project_id)})
