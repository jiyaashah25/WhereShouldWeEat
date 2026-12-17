from typing import Optional
from fastapi import APIRouter, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from services.google_places import (
    GooglePlacesError,
    autocomplete_locations,
    get_place_details,
    get_place_photo_media,
    search_places,
)

router = APIRouter(prefix="/api/places", tags=["places"])


@router.get("/search")
def search_worldwide_places(
    query: Optional[str] = Query(None, max_length=120),
    location: Optional[str] = Query(None, max_length=120),
    latitude: Optional[float] = Query(None, ge=-90.0, le=90.0),
    longitude: Optional[float] = Query(None, ge=-180.0, le=180.0),
    radius: float = Query(5000.0, ge=100.0, le=50000.0),
    cuisine: Optional[str] = Query(None, max_length=80),
    page_size: int = Query(20, ge=1, le=20),
    page_token: Optional[str] = Query(None, max_length=500),
):
    has_coords = latitude is not None and longitude is not None
    if not has_coords and not (location and location.strip()) and not (query and query.strip()) and not page_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a location, coordinates, or search query.",
        )

    try:
        data = search_places(
            query=query,
            location=location,
            latitude=latitude,
            longitude=longitude,
            radius=radius,
            cuisine=cuisine,
            page_size=page_size,
            page_token=page_token,
        )
        results = data["results"]
        return {
            "results": results,
            "count": len(results),
            "next_page_token": data.get("next_page_token"),
            "provider": "google_places",
        }
    except GooglePlacesError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)


@router.get("/photo")
def get_google_place_photo(
    name: str = Query(..., min_length=10, max_length=400),
    max_width: int = Query(800, ge=100, le=1600),
):
    try:
        photo_uri = get_place_photo_media(name, max_width_px=max_width)
        return RedirectResponse(url=photo_uri, status_code=status.HTTP_302_FOUND)
    except GooglePlacesError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)


@router.get("/autocomplete")
def autocomplete_place_location(
    input: str = Query(..., min_length=2, max_length=120, description="City, area, or country"),
):
    try:
        suggestions = autocomplete_locations(input)
        return {"suggestions": suggestions}
    except GooglePlacesError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)


@router.get("/{place_id}")
def get_google_place_detail(place_id: str):
    if not place_id.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="place_id is required.",
        )
    try:
        return get_place_details(place_id)
    except GooglePlacesError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)
