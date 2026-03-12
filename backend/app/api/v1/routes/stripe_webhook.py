from fastapi import APIRouter

from app.core.responses import envelope
from app.services.stripe_service import StripeService

router = APIRouter(prefix='/webhooks/stripe', tags=['webhooks'])
service = StripeService()


@router.post('')
async def stripe_webhook(payload: dict):
    result = await service.handle_webhook(payload)
    return envelope(result)
