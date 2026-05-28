from database.mongodb import projects_collection, analyses_collection, benchmarks_collection

async def create_indexes():
    await projects_collection.create_index("github_url", unique=True)
    await projects_collection.create_index("repository_name")
    await projects_collection.create_index("created_at")

    await analyses_collection.create_index("project_id")
    await analyses_collection.create_index("commit_hash")
    await analyses_collection.create_index("analysis_timestamp")

    await analyses_collection.create_index(
        [("project_id", 1), ("commit_hash", 1), ("analysis_type", 1)],
        unique=True,
    )

    await benchmarks_collection.create_index("kind")
    await benchmarks_collection.create_index(
        [("kind", 1), ("project_id", 1)],
        unique=True,
        partialFilterExpression={"kind": "project_metrics"},
    )
