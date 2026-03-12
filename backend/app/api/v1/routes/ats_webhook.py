from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.responses import envelope

router = APIRouter(prefix="/webhooks/ats", tags=["ats-webhook"])


@router.post("")
async def receive_ats_webhook(payload: dict, db: AsyncSession = Depends(get_db)):
    _ = db
    source = payload.get("source", "unknown")
    mapped = {
        "job": payload.get("job", {}),
        "candidates": payload.get("candidates", []),
    }
    return envelope({"accepted": True, "source": source, "mapped": mapped})
