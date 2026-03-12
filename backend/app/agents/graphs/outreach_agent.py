from __future__ import annotations

import uuid

from app.ai.chains import draft_email_sequence_chain
from app.ai.schemas import CandidateProfile


async def run_outreach(candidate_id: str, job_id: str, recruiter_id: str, profile_payload: dict, job_context: str) -> tuple[str, list[dict], dict]:
    session_id = str(uuid.uuid4())
    profile = CandidateProfile(**profile_payload)
    draft = draft_email_sequence_chain(profile, job_context, "professional")
    events: list[dict] = []
    for idx, message in enumerate(draft.messages, start=1):
        events.append({"type": "draft_ready", "step": f"draft_message_{idx}", "message": message.model_dump(), "hitl": True})
    return session_id, events, {"status": "paused_for_hitl", "messages": [m.model_dump() for m in draft.messages]}


async def approve_outreach_message(session_id: str, position: int, approved_message: dict) -> dict:
    return {"status": "message_approved", "session_id": session_id, "position": position, "message": approved_message}
