from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    org_name: str
    role: str = "AGENCY_ADMIN"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class GoogleAuthRequest(BaseModel):
    id_token: str


class RefreshRequest(BaseModel):
    refresh_token: str | None = None


class MagicLinkRequest(BaseModel):
    email: EmailStr
    client_id: str


class AuthTokens(BaseModel):
    access_token: str
    token_type: str = "bearer"


class GoogleCallbackQuery(BaseModel):
    code: str
    state: str | None = None
