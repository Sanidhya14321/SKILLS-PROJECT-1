from __future__ import annotations

import os
from datetime import UTC, datetime
from typing import Any

from celery import Celery

from app.agents.graphs.screening_agent import run_screening

# Initialize Celery app
celery = Celery(
    'neuralhire',
    broker=os.environ.get('REDIS_URL', 'redis://localhost:6379/0'),
    backend=os.environ.get('REDIS_URL', 'redis://localhost:6379/0'),
)

# Configure Celery
celery.conf.update(
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,
)


async def embed_candidate_cv(candidate_id: str, pdf_text: str) -> dict[str, Any]:
    return {
        'task': 'embed_candidate_cv',
        'candidate_id': candidate_id,
        'cv_text': pdf_text,
        'embedding_status': 'ready',
        'processed_at': datetime.now(UTC).isoformat(),
    }


async def score_new_application(candidate_id: str, job_id: str, cv_text: str, job_description: str) -> dict[str, Any]:
    events = await run_screening(candidate_id, job_id, cv_text, job_description, None)
    return {'task': 'score_new_application', 'events': events}


async def send_scheduled_email(message_id: str, to_email: str, subject: str, body: str) -> dict[str, Any]:
    return {'task': 'send_scheduled_email', 'message_id': message_id, 'to': to_email, 'subject': subject, 'status': 'sent'}


async def track_email_opens(event_payload: dict[str, Any]) -> dict[str, Any]:
    return {'task': 'track_email_opens', 'payload': event_payload, 'tracked': True}


async def notify_hitl_required(user_id: str, agent_name: str) -> dict[str, Any]:
    return {'task': 'notify_hitl_required', 'user_id': user_id, 'agent_name': agent_name, 'status': 'notified'}


async def notify_offer_accepted(application_id: str) -> dict[str, Any]:
    return {'task': 'notify_offer_accepted', 'application_id': application_id, 'status': 'notified'}


async def daily_pipeline_digest(recruiter_id: str) -> dict[str, Any]:
    return {'task': 'daily_pipeline_digest', 'recruiter_id': recruiter_id, 'generated_at': datetime.now(UTC).isoformat()}


async def weekly_revenue_report(org_id: str) -> dict[str, Any]:
    return {'task': 'weekly_revenue_report', 'org_id': org_id, 'generated_at': datetime.now(UTC).isoformat()}


async def ats_import_processor(payload: dict[str, Any]) -> dict[str, Any]:
    return {'task': 'ats_import_processor', 'payload': payload, 'processed': True}
