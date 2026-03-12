from sqlalchemy import JSON

try:
    from pgvector.sqlalchemy import Vector as VectorType

    def Vector(dim: int):
        return VectorType(dim)
except Exception:
    # Fallback for environments without pgvector installed.
    def Vector(dim: int):
        return JSON
