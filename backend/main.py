import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.health import router as health_router
from routes.places import router as places_router
from routes.restaurants import router as restaurants_router

load_dotenv(Path(__file__).resolve().parent / ".env")

app = FastAPI(
    title="Where Should We Eat? API",
    description="Backend API for restaurant discovery, filtering, and decision wheel.",
    version="0.1.0",
)

frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(places_router)
app.include_router(restaurants_router)


@app.get("/")
def root():
    return {"message": "Where Should We Eat? API is running."}
