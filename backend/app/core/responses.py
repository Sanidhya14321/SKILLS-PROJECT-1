from typing import Any


def envelope(data: Any, *, total: int | None = None, page: int | None = None, limit: int | None = None) -> dict[str, Any]:
    pages = (total + limit - 1) // limit if (total is not None and limit) else 1
    return {
        "data": data,
        "meta": {
            "total": total if total is not None else (len(data) if isinstance(data, list) else 1),
            "page": page or 1,
            "limit": limit or (len(data) if isinstance(data, list) else 1),
            "pages": pages,
        },
        "error": None,
    }


def error_envelope(message: str, *, code: str = "error", status: int = 400) -> dict[str, Any]:
    return {
        "data": None,
        "meta": None,
        "error": {"code": code, "message": message, "status": status},
    }
