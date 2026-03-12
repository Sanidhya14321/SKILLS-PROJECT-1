from fastapi import APIRouter

from app.core.responses import envelope

router = APIRouter(prefix='/webhooks/resend', tags=['webhooks'])


@router.post('')
async def resend_webhook(payload: dict):
    return envelope({'provider': 'resend', 'accepted': True, 'payload': payload})
