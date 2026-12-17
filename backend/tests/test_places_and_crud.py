import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from services.google_places import (
    GooglePlacesError,
    get_place_details,
    get_place_photo_media,
    search_places,
)


def _mock_place(place_id: str, name: str, address: str, rating: float = 4.6, cuisine: str = "Restaurant"):
    return {
        "id": place_id,
        "displayName": {"text": name},
        "formattedAddress": address,
        "location": {"latitude": 19.076, "longitude": 72.8777},
        "rating": rating,
        "userRatingCount": 250,
        "businessStatus": "OPERATIONAL",
        "primaryTypeDisplayName": {"text": cuisine},
        "types": ["restaurant"],
        "googleMapsUri": f"https://maps.google.com/?cid={place_id}",
    }


class TestGooglePlacesService(unittest.TestCase):
    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": "test-key"})
    @patch("services.google_places._make_request")
    def test_search_mumbai_london_tokyo_newyork(self, mock_req):
        for city in ["Mumbai", "London", "Tokyo", "New York"]:
            mock_req.return_value = {
                "places": [_mock_place(f"id_{city}", f"Bistro {city}", f"123 Main St, {city}")]
            }
            data = search_places(location=city)
            results = data["results"]
            self.assertEqual(len(results), 1)
            self.assertEqual(results[0]["name"], f"Bistro {city}")
            self.assertEqual(results[0]["source"], "google_places")

    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": "test-key"})
    @patch("services.google_places._make_request")
    def test_search_by_name_and_cuisine(self, mock_req):
        mock_req.return_value = {
            "places": [_mock_place("p1", "Trattoria Roma", "London, UK", cuisine="Italian Restaurant")]
        }
        data = search_places(query="Trattoria", cuisine="Italian", location="London")
        results = data["results"]
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["cuisine"], "Italian Restaurant")

    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": "test-key"})
    @patch("services.google_places._make_request")
    def test_search_by_coordinates_uses_nearby(self, mock_req):
        mock_req.return_value = {"places": [_mock_place("p2", "Nearby Cafe", "Tokyo, Japan")]}
        data = search_places(latitude=35.6762, longitude=139.6503)
        self.assertEqual(len(data["results"]), 1)
        called_url = mock_req.call_args[0][0]
        self.assertIn("places:searchNearby", called_url)

    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": "test-key"})
    @patch("services.google_places._make_request")
    def test_empty_results(self, mock_req):
        mock_req.return_value = {"places": []}
        data = search_places(location="Nowhereville")
        self.assertEqual(data["results"], [])

    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": ""})
    def test_missing_api_key(self):
        with self.assertRaises(GooglePlacesError) as ctx:
            search_places(location="Mumbai")
        self.assertEqual(ctx.exception.status_code, 503)

    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": "test-key"})
    @patch("services.google_places._make_request")
    def test_rate_limit_error(self, mock_req):
        mock_req.side_effect = GooglePlacesError("Rate limit exceeded", status_code=429)
        with self.assertRaises(GooglePlacesError) as ctx:
            search_places(location="London")
        self.assertEqual(ctx.exception.status_code, 429)

    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": "test-key"})
    @patch("services.google_places._make_request")
    def test_get_place_details(self, mock_req):
        mock_req.return_value = _mock_place("ChIJ123", "Spice Garden", "Mumbai, India", cuisine="Indian Restaurant")
        detail = get_place_details("ChIJ123")
        self.assertEqual(detail["place_id"], "ChIJ123")
        self.assertEqual(detail["name"], "Spice Garden")
        self.assertTrue(detail["google_maps_uri"].startswith("https://"))

    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": "test-key", "ENABLE_PLACE_PHOTOS": "true"})
    @patch("services.google_places._make_request")
    def test_photos_and_attribution_and_pagination(self, mock_req):
        place_with_photos = _mock_place("p_photo", "Photo Bistro", "Mumbai, India")
        place_with_photos["photos"] = [
            {
                "name": "places/p_photo/photos/ref1",
                "authorAttributions": [{"displayName": "Aarav", "uri": "https://maps.google.com/u/1"}],
            },
            {
                "name": "places/p_photo/photos/ref2",
                "authorAttributions": [{"displayName": "Maya"}],
            },
        ]
        place_no_photo = _mock_place("p_nophoto", "Plain Cafe", "Mumbai, India")
        mock_req.return_value = {
            "places": [place_with_photos, place_no_photo],
            "nextPageToken": "TOKEN_PAGE_2",
        }
        data = search_places(location="Mumbai", page_size=20)
        self.assertEqual(data["next_page_token"], "TOKEN_PAGE_2")
        self.assertEqual(len(data["results"][0]["photos"]), 2)
        self.assertEqual(data["results"][0]["photos"][0]["author_attributions"][0]["display_name"], "Aarav")
        self.assertEqual(data["results"][1]["photos"], [])

    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": "test-key", "ENABLE_PLACE_PHOTOS": "true"})
    @patch("services.google_places._make_request")
    def test_get_place_photo_media_and_quota(self, mock_req):
        mock_req.return_value = {"photoUri": "https://lh3.googleusercontent.com/sample"}
        uri = get_place_photo_media("places/p1/photos/ref1", max_width_px=600)
        self.assertEqual(uri, "https://lh3.googleusercontent.com/sample")

        mock_req.side_effect = GooglePlacesError("Quota exceeded", status_code=429)
        with self.assertRaises(GooglePlacesError) as ctx:
            get_place_photo_media("places/p1/photos/ref1")
        self.assertEqual(ctx.exception.status_code, 429)

    @patch.dict(os.environ, {"GOOGLE_PLACES_API_KEY": "test-key", "ENABLE_PLACE_PHOTOS": "false"})
    def test_photos_disabled_by_config(self):
        with self.assertRaises(GooglePlacesError) as ctx:
            get_place_photo_media("places/p1/photos/ref1")
        self.assertEqual(ctx.exception.status_code, 404)


if __name__ == "__main__":
    unittest.main()
