from fastapi import APIRouter
from app.database import test_connection

router = APIRouter(prefix="/db", tags=["Database Routes"])

@router.get("/test")
def test_db():
    """
    Simple endpoint to verify DB connection.
    """
    ok = test_connection()
    if ok:
        return {"status": "✅ Connected to Render Postgres"}
    else:
        return {"status": "❌ Failed to connect"}