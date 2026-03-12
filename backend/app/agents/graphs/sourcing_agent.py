from __future__ import annotations

import uuid

from app.agents.state.agent_state import AgentState
from app.agents.tools.search_tools import (
    create_candidate_draft,
    fetch_linkedin_profile,
    search_existing_candidates,
    web_search,
)


async def run_sourcing(task: str, role_criteria: str) -> tuple[str, list[dict], dict]:
    session_id = str(uuid.uuid4())
    state = AgentState(task=task)
    events: list[dict] = []

    for idx in range(1, 4):
        state.iteration_count += 1
        query = f"{role_criteria} candidate {idx}"
        results = await web_search(query)
        existing = await search_existing_candidates(role_criteria)
        profile = await fetch_linkedin_profile(f"https://linkedin.com/in/demo-{idx}")
        draft = await create_candidate_draft(profile)
        state.candidate_drafts.append(draft)
        events.append({"type": "tool_cycle", "iteration": state.iteration_count, "results": results, "existing": existing})

    short_list = state.candidate_drafts[:8]
    events.append({"type": "hitl_required", "message": "Here are sourced candidates. Review and approve which to add.", "candidates": short_list})
    return session_id, events, {"status": "paused_for_hitl", "candidate_drafts": short_list}


async def approve_sourcing(approved_candidates: list[dict], feedback: str | None) -> dict:
    return {"status": "completed", "approved_candidates": approved_candidates, "feedback": feedback}
