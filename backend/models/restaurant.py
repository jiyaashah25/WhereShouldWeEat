from datetime import datetime, timezone
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field, HttpUrl, field_validator


class FoodType(str, Enum):
    VEG = "veg"
    NON_VEG = "non-veg"
    VEGAN = "vegan"


class PriceRange(str, Enum):
    BUDGET = "$"
    MODERATE = "$$"
    UPSCALE = "$$$"
    FINE_DINING = "$$$$"


class RestaurantBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: str = Field(..., min_length=1, max_length=1000)
    cuisine: str = Field(..., min_length=1, max_length=80)
    location: str = Field(..., min_length=1, max_length=120)
    address: str = Field(..., min_length=1, max_length=250)
    price_range: PriceRange
    average_cost: float = Field(..., gt=0, le=10000)
    rating: float = Field(..., ge=0.0, le=5.0)
    food_type: FoodType
    image_url: str = Field(..., min_length=1, max_length=500)
    opening_hours: str = Field(..., min_length=1, max_length=120)

    @field_validator("name", "description", "cuisine", "location", "address", "opening_hours", "image_url")
    @classmethod
    def strip_non_empty(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Field cannot be empty or whitespace only.")
        return stripped

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, v: str) -> str:
        if not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("image_url must start with http:// or https://")
        return v


class RestaurantCreate(RestaurantBase):
    pass


class RestaurantUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    description: Optional[str] = Field(None, min_length=1, max_length=1000)
    cuisine: Optional[str] = Field(None, min_length=1, max_length=80)
    location: Optional[str] = Field(None, min_length=1, max_length=120)
    address: Optional[str] = Field(None, min_length=1, max_length=250)
    price_range: Optional[PriceRange] = None
    average_cost: Optional[float] = Field(None, gt=0, le=10000)
    rating: Optional[float] = Field(None, ge=0.0, le=5.0)
    food_type: Optional[FoodType] = None
    image_url: Optional[str] = Field(None, min_length=1, max_length=500)
    opening_hours: Optional[str] = Field(None, min_length=1, max_length=120)

    @field_validator("name", "description", "cuisine", "location", "address", "opening_hours", "image_url")
    @classmethod
    def strip_non_empty(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        stripped = v.strip()
        if not stripped:
            raise ValueError("Field cannot be empty or whitespace only.")
        return stripped

    @field_validator("image_url")
    @classmethod
    def validate_image_url(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not (v.startswith("http://") or v.startswith("https://")):
            raise ValueError("image_url must start with http:// or https://")
        return v


class RestaurantResponse(RestaurantBase):
    id: str
    created_at: datetime
