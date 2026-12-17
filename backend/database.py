import os
from pathlib import Path
from bson import ObjectId
from bson.errors import InvalidId
from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import PyMongoError

load_dotenv(Path(__file__).resolve().parent / ".env")

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
MONGODB_DB_NAME = os.getenv("MONGODB_DB_NAME", "where_should_we_eat")

client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=3000)
db = client[MONGODB_DB_NAME]
restaurants_collection = db["restaurants"]


def check_database_connection() -> bool:
    """Ping MongoDB to verify connectivity."""
    try:
        client.admin.command("ping")
        return True
    except PyMongoError:
        return False


def parse_object_id(id_str: str) -> ObjectId:
    """Parse a string into a MongoDB ObjectId, raising ValueError if invalid."""
    try:
        return ObjectId(id_str)
    except (InvalidId, TypeError) as exc:
        raise ValueError(f"Invalid restaurant ID format: {id_str}") from exc


def serialize_restaurant(doc: dict) -> dict:
    """Convert a MongoDB restaurant document into an API-ready dictionary."""
    return {
        "id": str(doc["_id"]),
        "name": doc["name"],
        "description": doc["description"],
        "cuisine": doc["cuisine"],
        "location": doc["location"],
        "address": doc["address"],
        "price_range": doc["price_range"],
        "average_cost": doc["average_cost"],
        "rating": doc["rating"],
        "food_type": doc["food_type"],
        "image_url": doc["image_url"],
        "opening_hours": doc["opening_hours"],
        "created_at": doc["created_at"],
    }
