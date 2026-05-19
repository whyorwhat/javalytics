from database.mongodb import projects_collection
from datetime import datetime, timezone
from bson import ObjectId
from models.project import Project


async def create_project(data: Project):

    project = {
        "project_name": data.project_name,
        "github_url": data.github_url,
        "default_branch": data.default_branch,
        "languages": data.languages,
        "description": data.description,
        "stars": data.stars,
        "forks": data.forks,
        "commits": data.commits,
        "issues": data.issues,
        "tags": data.tags,
        "created_at": datetime.now(timezone.utc),
        "status": data.status
    }

    result = await projects_collection.insert_one(project)

    return str(result.inserted_id)


async def delete_project(project_id: str):
    await projects_collection.delete_one({"_id": ObjectId(project_id)})
