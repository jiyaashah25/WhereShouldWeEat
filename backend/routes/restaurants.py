from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query, status
from database import parse_object_id, restaurants_collection, serialize_restaurant
from models.restaurant import (
    FoodType,
    PriceRange,
    RestaurantCreate,
    RestaurantResponse,
    RestaurantUpdate,
)

router = APIRouter(prefix="/api/restaurants", tags=["restaurants"])


@router.get("", response_model=List[RestaurantResponse])
def list_restaurants(
    search: Optional[str] = Query(None, description="Search by restaurant name (case-insensitive)"),
    cuisine: Optional[str] = Query(None, description="Filter by cuisine (case-insensitive)"),
    location: Optional[str] = Query(None, description="Filter by location/neighborhood (case-insensitive)"),
    price_range: Optional[PriceRange] = Query(None, description="Filter by budget tier ($, $$, $$$, $$$$)"),
    max_cost: Optional[float] = Query(None, gt=0, description="Filter by maximum average cost"),
    min_rating: Optional[float] = Query(None, ge=0.0, le=5.0, description="Filter by minimum rating"),
    food_type: Optional[FoodType] = Query(None, description="Filter by food preference (veg, non-veg, vegan)"),
    include_demo: bool = Query(False, description="Include demo seed records"),
):
    query: dict = {}
    if not include_demo:
        query["is_demo"] = {"$ne": True}

    if search and search.strip():
        query["name"] = {"$regex": search.strip(), "$options": "i"}
    if cuisine and cuisine.strip():
        query["cuisine"] = {"$regex": f"^{cuisine.strip()}$", "$options": "i"}
    if location and location.strip():
        query["location"] = {"$regex": location.strip(), "$options": "i"}
    if price_range is not None:
        query["price_range"] = price_range.value
    if max_cost is not None:
        query["average_cost"] = {"$lte": max_cost}
    if min_rating is not None:
        query["rating"] = {"$gte": min_rating}
    if food_type is not None:
        query["food_type"] = food_type.value

    cursor = restaurants_collection.find(query).sort("created_at", -1)
    return [serialize_restaurant(doc) for doc in cursor]


@router.get("/{restaurant_id}", response_model=RestaurantResponse)
def get_restaurant(restaurant_id: str):
    try:
        obj_id = parse_object_id(restaurant_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    doc = restaurants_collection.find_one({"_id": obj_id})
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Restaurant with id '{restaurant_id}' not found.",
        )
    return serialize_restaurant(doc)


@router.post("", response_model=RestaurantResponse, status_code=status.HTTP_201_CREATED)
def create_restaurant(payload: RestaurantCreate):
    doc = payload.model_dump(mode="json")
    doc["created_at"] = datetime.now(timezone.utc)
    result = restaurants_collection.insert_one(doc)
    created = restaurants_collection.find_one({"_id": result.inserted_id})
    return serialize_restaurant(created)


@router.put("/{restaurant_id}", response_model=RestaurantResponse)
def update_restaurant(restaurant_id: str, payload: RestaurantUpdate):
    try:
        obj_id = parse_object_id(restaurant_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    updates = payload.model_dump(exclude_unset=True, mode="json")
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields provided to update.",
        )

    result = restaurants_collection.update_one({"_id": obj_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Restaurant with id '{restaurant_id}' not found.",
        )

    updated = restaurants_collection.find_one({"_id": obj_id})
    return serialize_restaurant(updated)


@router.delete("/{restaurant_id}", status_code=status.HTTP_200_OK)
def delete_restaurant(restaurant_id: str):
    try:
        obj_id = parse_object_id(restaurant_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))

    result = restaurants_collection.delete_one({"_id": obj_id})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Restaurant with id '{restaurant_id}' not found.",
        )

    return {"message": "Restaurant deleted successfully.", "id": restaurant_id}
