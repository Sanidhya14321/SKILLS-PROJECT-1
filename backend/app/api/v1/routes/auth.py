from datetime import UTC, datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user, get_request_ip
from app.core.database import get_db
from app.core.rate_limiter import record_failed_attempt, reset_failed_attempts, too_many_attempts
from app.core.responses import envelope
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.models import Organization, Role, User
from app.schemas.auth import GoogleAuthRequest, LoginRequest, MagicLinkRequest, RefreshRequest, RegisterRequest

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register")
async def register(payload: RegisterRequest, response: Response, db: AsyncSession = Depends(get_db)):
    existing = await db.scalar(select(User).where(User.email == payload.email, User.deleted_at.is_(None)))
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")

    org = Organization(name=payload.org_name, slug=payload.org_name.lower().replace(" ", "-"))
    db.add(org)
    await db.flush()

    role = Role(payload.role) if payload.role in Role._value2member_map_ else Role.AGENCY_ADMIN
    user = User(email=payload.email, password_hash=hash_password(payload.password), org_id=org.id, role=role)
    db.add(user)
    await db.commit()
    await db.refresh(user)

    access_token = create_access_token(user.id, user.role.value, user.org_id)
    refresh_token = create_refresh_token(user.id)
    response.set_cookie("refresh_token", refresh_token, httponly=True, max_age=7 * 24 * 60 * 60, samesite="lax")
    return envelope({"access_token": access_token, "token_type": "bearer", "user_id": str(user.id)})


@router.post("/login")
async def login(
    payload: LoginRequest,
    response: Response,
    ip: str = Depends(get_request_ip),
    db: AsyncSession = Depends(get_db),
):
    if too_many_attempts(ip):
        raise HTTPException(status_code=429, detail="Too many failed login attempts. Try again later.")

    user = await db.scalar(select(User).where(User.email == payload.email, User.deleted_at.is_(None)))
    if not user or not user.password_hash or not verify_password(payload.password, user.password_hash):
        record_failed_attempt(ip)
        raise HTTPException(status_code=401, detail="Invalid credentials")

    reset_failed_attempts(ip)
    user.last_login = datetime.now(UTC)
    await db.commit()

    access_token = create_access_token(user.id, user.role.value, user.org_id)
    refresh_token = create_refresh_token(user.id)
    response.set_cookie("refresh_token", refresh_token, httponly=True, max_age=7 * 24 * 60 * 60, samesite="lax")
    return envelope({"access_token": access_token, "token_type": "bearer"})


@router.post("/google")
async def google_auth(payload: GoogleAuthRequest, response: Response, db: AsyncSession = Depends(get_db)):
    google_id = payload.id_token[:32]
    user = await db.scalar(select(User).where(User.google_id == google_id, User.deleted_at.is_(None)))
    if user is None:
        raise HTTPException(status_code=404, detail="No account linked to this Google identity")

    access_token = create_access_token(user.id, user.role.value, user.org_id)
    refresh_token = create_refresh_token(user.id)
    response.set_cookie("refresh_token", refresh_token, httponly=True, max_age=7 * 24 * 60 * 60, samesite="lax")
    return envelope({"access_token": access_token, "token_type": "bearer"})


@router.get("/google/callback")
async def google_callback(code: str, state: str | None = None):
    return envelope({"code": code, "state": state, "message": "Google OAuth callback received"})


@router.post("/refresh")
async def refresh_tokens(payload: RefreshRequest, request: Request):
    token = payload.refresh_token or request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="Missing refresh token")

    decoded = decode_token(token)
    if decoded.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid refresh token")

    user_id = decoded.get("sub")
    return envelope({"access_token": create_access_token(UUID(user_id), "RECRUITER", None), "token_type": "bearer"})


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie("refresh_token")
    return envelope({"logged_out": True})


@router.get("/me")
async def me(current_user: User = Depends(get_current_user)):
    return envelope(
        {
            "id": str(current_user.id),
            "email": current_user.email,
            "role": current_user.role.value,
            "org_id": str(current_user.org_id) if current_user.org_id else None,
        }
    )


@router.post("/magic-link")
async def create_magic_link(payload: MagicLinkRequest, db: AsyncSession = Depends(get_db)):
    user = await db.scalar(select(User).where(User.email == payload.email, User.deleted_at.is_(None)))
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.role != Role.CLIENT_VIEWER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only CLIENT_VIEWER can use magic link")

    token = create_access_token(user.id, user.role.value, user.org_id)
    return envelope({"magic_link": f"/client-portal?token={token}"})
