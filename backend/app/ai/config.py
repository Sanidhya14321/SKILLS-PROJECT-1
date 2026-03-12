from __future__ import annotations

import os
import time
from dataclasses import dataclass
from typing import Any

from app.core.config import settings

PRIMARY_MODEL = "claude-sonnet-4-20250514"
FAST_MODEL = "claude-haiku-4-5"
EMBEDDING_MODEL = "text-embedding-3-small"

os.environ.setdefault("LANGCHAIN_TRACING_V2", "true")
os.environ.setdefault("LANGCHAIN_PROJECT", f"neuralhire-{settings.environment}")


@dataclass
class CacheEntry:
    value: Any
    expires_at: float


class TTLCache:
    def __init__(self) -> None:
        self._store: dict[str, CacheEntry] = {}

    def get(self, key: str) -> Any | None:
        entry = self._store.get(key)
        if not entry:
            return None
        if entry.expires_at < time.time():
            self._store.pop(key, None)
            return None
        return entry.value

    def set(self, key: str, value: Any, ttl_seconds: int) -> None:
        self._store[key] = CacheEntry(value=value, expires_at=time.time() + ttl_seconds)


score_cache = TTLCache()  # 2 hours
market_cache = TTLCache()  # 30 minutes
