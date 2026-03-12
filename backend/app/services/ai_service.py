from __future__ import annotations

import time
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.chains import (
    draft_email_sequence_chain,
    extract_cv_chain,
    market_intel_chain,
    score_candidate_chain,
    summarise_activity_chain,
)
from app.ai.config import EMBEDDING_MODEL, FAST_MODEL, PRIMARY_MODEL
from app.ai.schemas import CandidateProfile
from app.models import AIUsage


def _estimate_cost(model: str, tokens_in: int, tokens_out: int) -> float:
    rates: dict[str, tuple[float, float]] = {
        "claude-sonnet-4-20250514": (3.0 / 1_000_000, 15.0 / 1_000_000),
        "claude-haiku-4-5": (0.25 / 1_000_000, 1.25 / 1_000_000),
        "text-embedding-3-small": (0.02 / 1_000_000, 0),
    }
    in_rate, out_rate = rates.get(model, (0, 0))
    return round(tokens_in * in_rate + tokens_out * out_rate, 8)


async def _log_usage(
    db: AsyncSession,
    *,
    org_id: UUID | None,
    user_id: UUID | None,
    model: str,
    tokens_in: int,
    tokens_out: int,
    feature: str,
    session_id: str | None = None,
) -> None:
    cost = _estimate_cost(model, tokens_in, tokens_out)
    usage = AIUsage(
        org_id=org_id,
        user_id=user_id,
        model=model,
        tokens_in=tokens_in,
        tokens_out=tokens_out,
        cost_usd=cost,
        feature=feature,
        session_id=session_id,
    )
    db.add(usage)
    await db.flush()


class AIService:
    async def extract_cv(
        self,
        cv_text: str,
        *,
        db: AsyncSession,
        org_id: UUID | None = None,
        user_id: UUID | None = None,
    ) -> dict[str, Any]:
        t0 = time.time()
        profile = extract_cv_chain(cv_text)
        latency_ms = int((time.time() - t0) * 1000)
        tokens_in = len(cv_text) // 4
        tokens_out = 200
        await _log_usage(
            db,
            org_id=org_id,
            user_id=user_id,
            model=FAST_MODEL,
            tokens_in=tokens_in,
            tokens_out=tokens_out,
            feature="extract_cv",
        )
        await db.commit()
        return {"profile": profile.model_dump(), "latency_ms": latency_ms}

    async def score_candidate(
        self,
        profile_data: dict[str, Any],
        job_description: str,
        requirements: str | None,
        *,
        db: AsyncSession,
        org_id: UUID | None = None,
        user_id: UUID | None = None,
    ) -> dict[str, Any]:
        t0 = time.time()
        profile = CandidateProfile(**profile_data)
        report = score_candidate_chain(profile, job_description, requirements)
        latency_ms = int((time.time() - t0) * 1000)
        tokens_in = len(job_description) // 4 + 100
        tokens_out = 400
        await _log_usage(
            db,
            org_id=org_id,
            user_id=user_id,
            model=PRIMARY_MODEL,
            tokens_in=tokens_in,
            tokens_out=tokens_out,
            feature="score_candidate",
        )
        await db.commit()
        return {"report": report.model_dump(), "latency_ms": latency_ms}

    async def market_chat(
        self,
        question: str,
        snippets: list[str],
        *,
        db: AsyncSession,
        org_id: UUID | None = None,
        user_id: UUID | None = None,
        session_id: str | None = None,
    ) -> dict[str, Any]:
        t0 = time.time()
        result = market_intel_chain(question, snippets)
        latency_ms = int((time.time() - t0) * 1000)
        tokens_in = len(question) // 4 + sum(len(s) // 4 for s in snippets)
        tokens_out = 600
        await _log_usage(
            db,
            org_id=org_id,
            user_id=user_id,
            model=PRIMARY_MODEL,
            tokens_in=tokens_in,
            tokens_out=tokens_out,
            feature="market_chat",
            session_id=session_id,
        )
        await db.commit()
        return {**result, "latency_ms": latency_ms}

    async def draft_sequence(
        self,
        profile_data: dict[str, Any],
        job_context: str,
        recruiter_tone: str,
        *,
        db: AsyncSession,
        org_id: UUID | None = None,
        user_id: UUID | None = None,
    ) -> dict[str, Any]:
        t0 = time.time()
        profile = CandidateProfile(**profile_data)
        sequence = draft_email_sequence_chain(profile, job_context, recruiter_tone)
        latency_ms = int((time.time() - t0) * 1000)
        await _log_usage(
            db,
            org_id=org_id,
            user_id=user_id,
            model=PRIMARY_MODEL,
            tokens_in=300,
            tokens_out=900,
            feature="draft_sequence",
        )
        await db.commit()
        return {"sequence": sequence.model_dump(), "latency_ms": latency_ms}

    async def summarise_timeline(
        self,
        activities: list[dict[str, Any]],
        *,
        db: AsyncSession,
        org_id: UUID | None = None,
        user_id: UUID | None = None,
    ) -> dict[str, Any]:
        t0 = time.time()
        summary = summarise_activity_chain(activities)
        latency_ms = int((time.time() - t0) * 1000)
        await _log_usage(
            db,
            org_id=org_id,
            user_id=user_id,
            model=FAST_MODEL,
            tokens_in=len(activities) * 50,
            tokens_out=200,
            feature="summarise_timeline",
        )
        await db.commit()
        return {"summary": summary, "latency_ms": latency_ms}


ai_service = AIService()
