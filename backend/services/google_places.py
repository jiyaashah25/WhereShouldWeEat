import json
import logging
import os
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

PLACES_BASE_URL = "https://places.googleapis.com/v1"
BASE_PLACE_FIELDS = [
    "places.id",
    "places.displayName",
    "places.formattedAddress",
    "places.location",
    "places.rating",
    "places.userRatingCount",
    "places.businessStatus",
    "places.primaryTypeDisplayName",
    "places.types",
    "places.googleMapsUri",
    "places.priceLevel",
    "places.currentOpeningHours.openNow",
    "places.photos",
]
SEARCH_FIELD_MASK = ",".join([*BASE_PLACE_FIELDS, "nextPageToken"])
NEARBY_FIELD_MASK = ",".join(BASE_PLACE_FIELDS)
DETAIL_FIELD_MASK = ",".join(
    [
        "id",
        "displayName",
        "formattedAddress",
        "location",
        "rating",
        "userRatingCount",
        "businessStatus",
        "primaryTypeDisplayName",
        "types",
        "googleMapsUri",
        "priceLevel",
        "currentOpeningHours.openNow",
        "photos",
    ]
)


def photos_enabled() -> bool:
    return os.getenv("ENABLE_PLACE_PHOTOS", "true").strip().lower() != "false"


class GooglePlacesError(Exception):
    """Custom exception for Google Places API errors."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _get_api_key() -> str:
    api_key = os.getenv("GOOGLE_PLACES_API_KEY", "").strip()
    if not api_key or api_key == "your_key_here":
        raise GooglePlacesError(
            "Google Places API key is not configured on the server.",
            status_code=503,
        )
    return api_key


def _make_request(
    url: str,
    method: str = "POST",
    body: Optional[Dict[str, Any]] = None,
    field_mask: Optional[str] = None,
    timeout: int = 10,
) -> Dict[str, Any]:
    api_key = _get_api_key()
    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": api_key,
    }
    if field_mask:
        headers["X-Goog-FieldMask"] = field_mask

    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)

    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        status = exc.code
        google_msg = ""
        try:
            err_body = exc.read().decode("utf-8")
            err_json = json.loads(err_body) if err_body else {}
            google_msg = (err_json.get("error") or {}).get("message", "")
        except Exception:
            google_msg = ""
        logger.warning("Google Places API HTTP %s: %s", status, google_msg or "No detail")
        if status == 429:
            raise GooglePlacesError(
                "Google Places rate limit or quota exceeded. Please try again later.",
                status_code=429,
            ) from exc
        if status in (401, 403):
            raise GooglePlacesError(
                "Google Places API key is invalid or lacks permission for Places API (New).",
                status_code=502,
            ) from exc
        if status == 400:
            detail = f"Invalid search parameters sent to Google Places: {google_msg}" if google_msg else "Invalid search parameters sent to Google Places."
            raise GooglePlacesError(detail, status_code=400) from exc
        if status == 404:
            raise GooglePlacesError(
                "Requested place was not found.",
                status_code=404,
            ) from exc
        raise GooglePlacesError(
            f"Google Places service returned an error (status {status}).",
            status_code=502,
        ) from exc
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise GooglePlacesError(
            "Unable to reach Google Places service. Please check network connectivity.",
            status_code=503,
        ) from exc


def normalize_place(place: Dict[str, Any]) -> Dict[str, Any]:
    """Normalize a Google Places API (New) place object into our app schema."""
    display_name = place.get("displayName") or {}
    primary_type = place.get("primaryTypeDisplayName") or {}
    loc = place.get("location") or {}
    opening = place.get("currentOpeningHours") or {}

    photos = []
    if photos_enabled():
        for p in place.get("photos") or []:
            name = p.get("name")
            if not name:
                continue
            attrs = [
                {
                    "display_name": a.get("displayName", ""),
                    "uri": a.get("uri", ""),
                }
                for a in (p.get("authorAttributions") or [])
                if a.get("displayName")
            ]
            photos.append({"name": name, "author_attributions": attrs})

    return {
        "source": "google_places",
        "place_id": place.get("id", ""),
        "name": display_name.get("text") or "Unnamed Restaurant",
        "address": place.get("formattedAddress") or "Address unavailable",
        "latitude": loc.get("latitude"),
        "longitude": loc.get("longitude"),
        "rating": place.get("rating"),
        "user_rating_count": place.get("userRatingCount"),
        "business_status": place.get("businessStatus"),
        "price_level": place.get("priceLevel"),
        "open_now": opening.get("openNow"),
        "cuisine": primary_type.get("text") or "Restaurant",
        "types": place.get("types") or [],
        "google_maps_uri": place.get("googleMapsUri"),
        "photos": photos,
    }


def search_places(
    query: Optional[str] = None,
    location: Optional[str] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
    radius: float = 5000.0,
    cuisine: Optional[str] = None,
    page_size: int = 20,
    page_token: Optional[str] = None,
) -> Dict[str, Any]:
    """Search worldwide restaurants via Places API (New) Text Search or Nearby Search."""
    clamped_size = max(1, min(page_size, 20))

    # Use Nearby Search (New) when coordinates are provided without a text query
    if latitude is not None and longitude is not None and not (query or cuisine) and not page_token:
        body = {
            "includedTypes": ["restaurant"],
            "maxResultCount": clamped_size,
            "locationRestriction": {
                "circle": {
                    "center": {"latitude": latitude, "longitude": longitude},
                    "radius": max(100.0, min(radius, 50000.0)),
                }
            },
        }
        data = _make_request(
            f"{PLACES_BASE_URL}/places:searchNearby",
            method="POST",
            body=body,
            field_mask=NEARBY_FIELD_MASK,
        )
        return {
            "results": [normalize_place(p) for p in data.get("places", [])],
            "next_page_token": data.get("nextPageToken"),
        }

    # Build text query for Text Search (New)
    parts = []
    if query and query.strip():
        parts.append(query.strip())
    if cuisine and cuisine.strip():
        parts.append(cuisine.strip())
    if not parts:
        parts.append("restaurants")
    elif "restaurant" not in " ".join(parts).lower():
        parts.append("restaurants")

    if location and location.strip():
        parts.append(f"in {location.strip()}")

    text_query = " ".join(parts)
    body: Dict[str, Any] = {
        "textQuery": text_query,
        "pageSize": clamped_size,
    }
    if page_token and page_token.strip():
        body["pageToken"] = page_token.strip()

    if latitude is not None and longitude is not None:
        body["locationBias"] = {
            "circle": {
                "center": {"latitude": latitude, "longitude": longitude},
                "radius": max(100.0, min(radius, 50000.0)),
            }
        }

    data = _make_request(
        f"{PLACES_BASE_URL}/places:searchText",
        method="POST",
        body=body,
        field_mask=SEARCH_FIELD_MASK,
    )
    return {
        "results": [normalize_place(p) for p in data.get("places", [])],
        "next_page_token": data.get("nextPageToken"),
    }


def get_place_photo_media(photo_name: str, max_width_px: int = 800) -> str:
    """Resolve a Google Place Photo (New) media URL without exposing the API key."""
    if not photos_enabled():
        raise GooglePlacesError("Place photos are disabled by configuration.", status_code=404)

    cleaned = photo_name.strip().lstrip("/")
    if not cleaned.startswith("places/") or "/photos/" not in cleaned:
        raise GooglePlacesError("Invalid photo resource name.", status_code=400)

    clamped_width = max(100, min(max_width_px, 1600))
    url = f"{PLACES_BASE_URL}/{cleaned}/media?maxWidthPx={clamped_width}&skipHttpRedirect=true"
    data = _make_request(url, method="GET")
    photo_uri = data.get("photoUri")
    if not photo_uri:
        raise GooglePlacesError("Photo media URI not available.", status_code=404)
    return photo_uri


def autocomplete_locations(input_text: str) -> List[Dict[str, str]]:
    """Return location suggestions using Places API (New) Autocomplete."""
    cleaned = input_text.strip()
    if len(cleaned) < 2:
        return []

    body = {
        "input": cleaned,
        "includedPrimaryTypes": ["(regions)"],
    }
    data = _make_request(
        f"{PLACES_BASE_URL}/places:autocomplete",
        method="POST",
        body=body,
    )

    suggestions = []
    for item in data.get("suggestions", []):
        pred = item.get("placePrediction")
        if not pred:
            continue
        text_obj = pred.get("text") or {}
        suggestions.append(
            {
                "place_id": pred.get("placeId", ""),
                "description": text_obj.get("text", ""),
            }
        )
    return suggestions


def get_place_details(place_id: str) -> Dict[str, Any]:
    """Fetch details for a single Google Place ID."""
    safe_id = urllib.parse.quote(place_id.strip(), safe="")
    data = _make_request(
        f"{PLACES_BASE_URL}/places/{safe_id}",
        method="GET",
        field_mask=DETAIL_FIELD_MASK,
    )
    return normalize_place(data)
