from datetime import UTC, datetime, timedelta

FAILED_LOGIN_BUCKET: dict[str, list[datetime]] = {}
WINDOW_MINUTES = 15
MAX_ATTEMPTS = 5


def too_many_attempts(ip: str) -> bool:
    now = datetime.now(UTC)
    window_start = now - timedelta(minutes=WINDOW_MINUTES)
    bucket = [ts for ts in FAILED_LOGIN_BUCKET.get(ip, []) if ts >= window_start]
    FAILED_LOGIN_BUCKET[ip] = bucket
    return len(bucket) >= MAX_ATTEMPTS


def record_failed_attempt(ip: str) -> None:
    FAILED_LOGIN_BUCKET.setdefault(ip, []).append(datetime.now(UTC))


def reset_failed_attempts(ip: str) -> None:
    FAILED_LOGIN_BUCKET.pop(ip, None)
