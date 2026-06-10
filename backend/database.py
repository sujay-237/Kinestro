import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env"))

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")

# Atlas-optimized client settings
client = AsyncIOMotorClient(
    MONGO_URI,
    serverSelectionTimeoutMS=5000,
    maxPoolSize=50,
    minPoolSize=5,
)

db = client.kinestro

patients_collection = db.patients
stats_collection = db.daily_stats
settings_collection = db.settings
