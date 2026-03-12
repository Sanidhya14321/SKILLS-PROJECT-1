from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class EnvelopeMeta(BaseModel):
    total: int
    page: int
    limit: int
    pages: int


class ErrorPayload(BaseModel):
    code: str
    message: str
    status: int


class Envelope(BaseModel):
    data: Any
    meta: EnvelopeMeta | None
    error: ErrorPayload | None


class BaseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
    updated_at: datetime
    deleted_at: datetime | None = None
