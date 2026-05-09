from pymongo import MongoClient

uri = "..."

client = MongoClient(uri)

db = client["JavalyticsCluster"]

# add collections
# classes_collection = db["classes"]