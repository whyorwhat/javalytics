from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import os

load_dotenv("mongo.env")

MONGO_URI = os.getenv("MONGO_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME")

# Motor is the async MongoDB client used by FastAPI handlers.
client = AsyncIOMotorClient(MONGO_URI)

db = client[DATABASE_NAME]

# Collections
projects_collection = db["projects"]
analyses_collection = db["analyses"]
benchmarks_collection = db["benchmarks"]
