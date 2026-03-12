from __future__ import annotations

import json
from datetime import UTC, datetime
from typing import Any, AsyncGenerator
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graphs.market_intel_agent import run_market_intel
from app.agents.graphs.outreach_agent import approve_outreach_message, run_outreach
from app.agents.graphs.screening_agent import run_screening
from app.agents.graphs.sourcing_agent import approve_sourcing, run_sourcing
from app.api.v1.deps import get_current_user
from app.core.database import get_db
from app.core.responses import envelope
from app.models import AgentEvent, AgentRun, Role, User
from app.services.agent_manager import agent_registry, agent_router, agent_session_manager

router = APIRouter(prefix="/agents", tags=["agents"])


class AgentRunRequest(BaseModel):
    agent_name: str | None = None
    task: str
    params: dict[str, Any] = Field(default_factory=dict)


class HITLResumeRequest(BaseModel):
    feedback: str | None = None
    approved_candidates: list[dict] = Field(default_factory=list)
    position: int | None = None
    approved_message: dict | None = None


async def _event_stream(events: list[dict]) -> AsyncGenerator[str, None]:
    for event in events:
        yield f"data: {json.dumps(event)}\n\n"
    yield "data: [DONE]\n\n"


async def _persist_run(db: AsyncSession, org_id, user_id, agent_name: str, session_id: str, status: str, payload: dict) -> AgentRun:
    run = AgentRun(
        org_id=org_id,
        user_id=user_id,
        agent_name=agent_name,
        status=status,
        session_id=session_id,
        input_payload=payload,
        output_payload={},
        started_at=datetime.now(UTC),
    )
    db.add(run)
    await db.flush()
    return run


@router.get("/")
async def list_registered_agents(current_user: User = Depends(get_current_user)):
    _ = current_user
    stats = []
    for cfg in agent_registry.list():
        stats.append(
            {
                "name": cfg.name,
                "max_concurrent": cfg.max_concurrent,
                "timeout_seconds": cfg.timeout_seconds,
                "requires_hitl": cfg.requires_hitl,
                "running": agent_session_manager.running_counts[cfg.name],
            }
        )
    return envelope(stats)


@router.post("/run")
async def run_agent(body: AgentRunRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    agent_name = body.agent_name or agent_router.route(body.task)
    if agent_name not in {cfg.name for cfg in agent_registry.list()}:
        raise HTTPException(status_code=400, detail="Unknown agent")

    if agent_name == "sourcing_agent":
        role_criteria = body.params.get("role_criteria", body.task)
        session_id, events, final_state = await run_sourcing(body.task, role_criteria)
    elif agent_name == "screening_agent":
        session_id = str(uuid4())
        events = await run_screening(
            candidate_id=body.params.get("candidate_id", "candidate-1"),
            job_id=body.params.get("job_id", "job-1"),
            cv_text=body.params.get("cv_text", body.task),
            job_description=body.params.get("job_description", ""),
            requirements=body.params.get("requirements"),
        )
        final_state = {"status": "completed"}
    elif agent_name == "outreach_agent":
        session_id, events, final_state = await run_outreach(
            candidate_id=body.params.get("candidate_id", "candidate-1"),
            job_id=body.params.get("job_id", "job-1"),
            recruiter_id=str(current_user.id),
            profile_payload=body.params.get("candidate_profile", {"name": "Candidate"}),
            job_context=body.params.get("job_context", "the open role"),
        )
    else:
        session_id = str(uuid4())
        events = await run_market_intel(body.task, body.params.get("snippets", []))
        final_state = {"status": "completed"}

    run = await _persist_run(db, current_user.org_id, current_user.id, agent_name, session_id, final_state["status"], body.model_dump())
    for idx, event in enumerate(events):
        db.add(AgentEvent(run_id=run.id, event_type=event.get("type", "event"), payload=event, event_order=idx))
    await db.commit()

    return StreamingResponse(_event_stream(events), media_type="text/event-stream")


@router.get("/runs")
async def list_runs(page: int = 1, limit: int = 20, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = select(AgentRun).where(AgentRun.deleted_at.is_(None)).order_by(AgentRun.created_at.desc())
    if current_user.role != Role.SUPER_ADMIN:
        query = query.where(AgentRun.org_id == current_user.org_id)
    runs = (await db.scalars(query.offset((page - 1) * limit).limit(limit))).all()
    payload = [
        {
            "id": str(r.id),
            "agent_name": r.agent_name,
            "status": r.status,
            "session_id": r.session_id,
            "created_at": r.created_at.isoformat(),
        }
        for r in runs
    ]
    return envelope(payload, total=len(payload), page=page, limit=limit)


@router.get("/runs/{run_id}")
async def run_detail(run_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    run = await db.scalar(select(AgentRun).where(AgentRun.id == run_id, AgentRun.deleted_at.is_(None)))
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    if current_user.role != Role.SUPER_ADMIN and run.org_id != current_user.org_id:
        raise HTTPException(status_code=403, detail="Forbidden")

    events = (await db.scalars(select(AgentEvent).where(AgentEvent.run_id == run.id).order_by(AgentEvent.event_order.asc()))).all()
    return envelope(
        {
            "run": {
                "id": str(run.id),
                "agent_name": run.agent_name,
                "status": run.status,
                "session_id": run.session_id,
            },
            "events": [e.payload for e in events],
        }
    )


@router.post("/runs/{run_id}/resume")
async def resume_run(run_id: str, body: HITLResumeRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    run = await db.scalar(select(AgentRun).where(AgentRun.id == run_id, AgentRun.deleted_at.is_(None)))
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    if current_user.role != Role.SUPER_ADMIN and run.org_id != current_user.org_id:
        raise HTTPException(status_code=403, detail="Forbidden")

    if run.agent_name == "sourcing_agent":
        result = await approve_sourcing(body.approved_candidates, body.feedback)
    elif run.agent_name == "outreach_agent":
        result = await approve_outreach_message(run.session_id, body.position or 1, body.approved_message or {})
    else:
        result = {"status": "no_hitl_required"}

    run.status = "completed"
    run.output_payload = result
    run.completed_at = datetime.now(UTC)
    db.add(AgentEvent(run_id=run.id, event_type="resume", payload=result, event_order=9999))
    await db.commit()
    return envelope(result)


@router.delete("/runs/{run_id}")
async def terminate_run(run_id: str, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    run = await db.scalar(select(AgentRun).where(AgentRun.id == run_id, AgentRun.deleted_at.is_(None)))
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    if current_user.role != Role.SUPER_ADMIN and run.org_id != current_user.org_id:
        raise HTTPException(status_code=403, detail="Forbidden")

    run.status = "terminated"
    run.completed_at = datetime.now(UTC)
    await db.commit()
    return envelope({"terminated": True, "run_id": run_id})


@router.get("/metrics")
async def agent_metrics(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = select(AgentRun).where(AgentRun.deleted_at.is_(None))
    if current_user.role != Role.SUPER_ADMIN:
        query = query.where(AgentRun.org_id == current_user.org_id)
    runs = (await db.scalars(query)).all()
    total = len(runs)
    successes = len([r for r in runs if r.status == "completed"])
    durations = [r.duration_ms or 0 for r in runs]
    by_agent: dict[str, int] = {}
    for run in runs:
        by_agent[run.agent_name] = by_agent.get(run.agent_name, 0) + 1
    return envelope(
        {
            "runs_per_agent": by_agent,
            "runs_day": total,
            "avg_duration_ms": int(sum(durations) / max(1, len(durations))),
            "success_rate": round(successes / max(1, total), 4),
            "token_usage": 0,
            "cost_per_agent": {},
            "hitl_approval_rate": 1.0,
        }
    )
