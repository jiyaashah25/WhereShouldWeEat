from fastapi import APIRouter
from database import check_database_connection

router = APIRouter(tags=["health"])


@router.get("/health")
def health_check():
    db_connected = check_database_connection()
    return {
        "status": "ok",
        "service": "where-should-we-eat-api",
        "database": "connected" if db_connected else "disconnected",
    }
