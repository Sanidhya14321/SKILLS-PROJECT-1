from fastapi import APIRouter

from app.api.v1.routes.agents import router as agents_router
from app.api.v1.routes.ai import router as ai_router
from app.api.v1.routes.ats_webhook import router as ats_webhook_router
from app.api.v1.routes.auth import router as auth_router
from app.api.v1.routes.crud import router as crud_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(ai_router)
api_router.include_router(agents_router)
api_router.include_router(ats_webhook_router)
api_router.include_router(crud_router)
