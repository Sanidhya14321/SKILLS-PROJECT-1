import json
from typing import AsyncGenerator

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.ai.chains import (
    draft_email_sequence_chain,
    extract_cv_chain,
    market_intel_chain,
    score_candidate_chain,
    summarise_activity_chain,
)
from app.core.responses import envelope

router = APIRouter(prefix="/ai", tags=["ai"])


class ExtractCVRequest(BaseModel):
    cv_text: str


class ScoreRequest(BaseModel):
    candidate_profile: dict
    job_description: str
    requirements: str | None = None


class MarketChatRequest(BaseModel):
    question: str
    report_snippets: list[str] = []


class DraftSequenceRequest(BaseModel):
    candidate_profile: dict
    job_context: str
    sequence_type: str = "3-touch"
    recruiter_tone: str = "professional"


class SummariseTimelineRequest(BaseModel):
    activities: list[dict]


async def sse_stream(payload: dict) -> AsyncGenerator[str, None]:
    for key, value in payload.items():
        yield f"event: {key}\n"
        yield f"data: {json.dumps(value)}\n\n"


@router.post("/extract-cv")
async def extract_cv(payload: ExtractCVRequest):
    profile = extract_cv_chain(payload.cv_text)
    return envelope(profile.model_dump())


@router.post("/score")
async def score_candidate(payload: ScoreRequest):
    from app.ai.schemas import CandidateProfile

    profile = CandidateProfile(**payload.candidate_profile)
    report = score_candidate_chain(profile, payload.job_description, payload.requirements)
    return envelope(report.model_dump())


@router.post("/market-chat")
async def market_chat(payload: MarketChatRequest):
    response = market_intel_chain(payload.question, payload.report_snippets)
    return StreamingResponse(sse_stream(response), media_type="text/event-stream")


@router.post("/draft-sequence")
async def draft_sequence(payload: DraftSequenceRequest):
    from app.ai.schemas import CandidateProfile

    profile = CandidateProfile(**payload.candidate_profile)
    sequence = draft_email_sequence_chain(profile, payload.job_context, payload.recruiter_tone)
    return envelope(sequence.model_dump())


@router.post("/summarise-timeline")
async def summarise_timeline(payload: SummariseTimelineRequest):
    summary = summarise_activity_chain(payload.activities)
    return envelope({"summary": summary})
