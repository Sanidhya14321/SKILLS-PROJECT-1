from datetime import datetime
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import assert_same_org_or_super_admin, get_current_user, require_roles
from app.core.database import get_db
from app.core.responses import envelope
from app.models import MODEL_REGISTRY, Role, User

router = APIRouter(tags=["crud"])


def _serialize_instance(instance: Any) -> dict[str, Any]:
    payload: dict[str, Any] = {}
    for col in instance.__table__.columns:  # noqa: SLF001
        value = getattr(instance, col.name)
        if isinstance(value, datetime):
            payload[col.name] = value.isoformat()
        elif isinstance(value, UUID):
            payload[col.name] = str(value)
        elif hasattr(value, "value"):
            payload[col.name] = value.value
        else:
            payload[col.name] = value
    return payload


@router.get("/{entity}")
async def list_entities(
    entity: str,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    model = MODEL_REGISTRY.get(entity)
    if not model:
        raise HTTPException(status_code=404, detail="Entity not found")

    query = select(model).where(model.deleted_at.is_(None))
    if hasattr(model, "org_id") and current_user.role != Role.SUPER_ADMIN:
        query = query.where(model.org_id == current_user.org_id)

    total = await db.scalar(select(func.count()).select_from(query.subquery()))
    rows = (await db.scalars(query.offset((page - 1) * limit).limit(limit))).all()
    return envelope([_serialize_instance(row) for row in rows], total=total or 0, page=page, limit=limit)


@router.post("/{entity}")
async def create_entity(
    entity: str,
    payload: dict[str, Any],
    current_user: User = Depends(require_roles(Role.AGENCY_ADMIN, Role.RECRUITER, Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    model = MODEL_REGISTRY.get(entity)
    if not model:
        raise HTTPException(status_code=404, detail="Entity not found")

    if hasattr(model, "org_id") and "org_id" not in payload and current_user.org_id:
        payload["org_id"] = current_user.org_id

    instance = model(**payload)
    db.add(instance)
    await db.commit()
    await db.refresh(instance)
    return envelope(_serialize_instance(instance))


@router.get("/{entity}/{item_id}")
async def get_entity(
    entity: str,
    item_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    model = MODEL_REGISTRY.get(entity)
    if not model:
        raise HTTPException(status_code=404, detail="Entity not found")

    instance = await db.scalar(select(model).where(model.id == item_id, model.deleted_at.is_(None)))
    if not instance:
        raise HTTPException(status_code=404, detail="Record not found")

    org_id = getattr(instance, "org_id", None)
    assert_same_org_or_super_admin(current_user, org_id)
    return envelope(_serialize_instance(instance))


@router.patch("/{entity}/{item_id}")
async def patch_entity(
    entity: str,
    item_id: UUID,
    payload: dict[str, Any],
    current_user: User = Depends(require_roles(Role.AGENCY_ADMIN, Role.RECRUITER, Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    model = MODEL_REGISTRY.get(entity)
    if not model:
        raise HTTPException(status_code=404, detail="Entity not found")

    instance = await db.scalar(select(model).where(model.id == item_id, model.deleted_at.is_(None)))
    if not instance:
        raise HTTPException(status_code=404, detail="Record not found")

    org_id = getattr(instance, "org_id", None)
    assert_same_org_or_super_admin(current_user, org_id)

    for key, value in payload.items():
        if hasattr(instance, key):
            setattr(instance, key, value)

    await db.commit()
    await db.refresh(instance)
    return envelope(_serialize_instance(instance))


@router.delete("/{entity}/{item_id}")
async def delete_entity(
    entity: str,
    item_id: UUID,
    current_user: User = Depends(require_roles(Role.AGENCY_ADMIN, Role.RECRUITER, Role.SUPER_ADMIN)),
    db: AsyncSession = Depends(get_db),
):
    model = MODEL_REGISTRY.get(entity)
    if not model:
        raise HTTPException(status_code=404, detail="Entity not found")

    instance = await db.scalar(select(model).where(model.id == item_id, model.deleted_at.is_(None)))
    if not instance:
        raise HTTPException(status_code=404, detail="Record not found")

    org_id = getattr(instance, "org_id", None)
    assert_same_org_or_super_admin(current_user, org_id)

    instance.deleted_at = datetime.utcnow()
    await db.commit()
    return envelope({"deleted": True, "id": str(item_id)})
