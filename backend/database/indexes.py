from mongodb import projects_collection, analyses_collection

async def create_indexes():
    await projects_collection.create_index("github_url", unique=True)
    await analyses_collection.create_index("project_id")
    await analyses_collection.create_index("analysis_timestamp")