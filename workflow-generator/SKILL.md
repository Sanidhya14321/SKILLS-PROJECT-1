---
name: workflow-generator
description: >
  Generates automated workflows, event-driven pipelines, background jobs, scheduled tasks,
  webhooks, and business process automations for web applications.
  Trigger this skill when the user says "automate this process", "run this on a schedule",
  "trigger when X happens", "send a notification when", "process in the background",
  "build a pipeline", "add a webhook", "retry failed jobs", "queue this task",
  "n8n workflow", "Celery task", "cron job", or any request for automation beyond request/response.
  Works with backend-crm (for data triggers), ml-integrator (for AI-powered workflows),
  mcp-creator (for agent-driven workflows), and app-integration (for event wiring).
---

# Workflow Generator Skill

Designs and generates **event-driven automations, background jobs, and business process pipelines**
for web applications. Every workflow is observable, retryable, and failure-tolerant.

---

## Step 1: Classify the Workflow

| Type | Description | Tool |
|---|---|---|
| **Background Job** | Long-running task off the request cycle | Celery / ARQ / BullMQ |
| **Scheduled Task** | Runs on a cron schedule | Celery Beat / node-cron / pg_cron |
| **Event-Driven** | Triggers on a domain event | Domain events + message queue |
| **Webhook Handler** | Triggered by external system (Stripe, GitHub) | FastAPI endpoint + queue |
| **Multi-step Pipeline** | Sequential or parallel steps with state | Temporal / Prefect / custom |
| **AI Agent Workflow** | LLM-orchestrated multi-step reasoning | LangGraph / custom with MCP |
| **Low-code Automation** | Visual workflow (n8n, Zapier, Make) | n8n self-hosted |

---

## Step 2: Workflow Definition Template

Every workflow must define:

```python
# workers/workflows/[workflow_name].py

from dataclasses import dataclass
from datetime import timedelta
from typing import Any

@dataclass
class WorkflowConfig:
    name: str                          # Human-readable name
    trigger: str                       # "event:deal.created" | "cron:0 9 * * *" | "webhook"
    timeout: timedelta                 # Max total runtime
    max_retries: int                   # Retry attempts on failure
    retry_delay: timedelta             # Time between retries (exponential backoff)
    notify_on_failure: str             # Email/Slack channel for alerts

# The workflow function
async def run(context: dict[str, Any]) -> dict[str, Any]:
    """
    Input:  context — event payload or scheduled trigger data
    Output: result dict with status and any output data
    Idempotency: safe to re-run with same input (check + upsert pattern)
    """
    ...
```

---

## Step 3: Common Workflow Patterns

### 3a. Welcome Email on User Registration

```python
# Trigger: event:user.created
# Stack: Celery + Resend

@celery_app.task(bind=True, max_retries=3, default_retry_delay=60)
def send_welcome_email(self, user_id: str):
    try:
        user = db.get_user(user_id)
        email_service.send(
            to=user.email,
            template="welcome",
            data={"name": user.first_name, "login_url": settings.APP_URL}
        )
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60 * (2 ** self.request.retries))
```

### 3b. Scheduled Daily Digest

```python
# Trigger: cron:0 8 * * 1-5 (weekdays at 8am)
@celery_app.task
def send_daily_digest():
    orgs = db.get_active_orgs()
    for org in orgs:
        metrics = analytics.get_daily_summary(org.id)
        for admin in org.admins:
            email_service.send(to=admin.email, template="daily_digest", data=metrics)
```

### 3c. Webhook Handler (Stripe)

```python
# routes/webhooks/stripe.py
@router.post("/webhooks/stripe")
async def stripe_webhook(request: Request, background_tasks: BackgroundTasks):
    payload = await request.body()
    sig = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(payload, sig, settings.STRIPE_WEBHOOK_SECRET)
    except ValueError:
        raise HTTPException(400, "Invalid payload")
    except stripe.error.SignatureVerificationError:
        raise HTTPException(400, "Invalid signature")

    # Dispatch to background — webhook must return 200 fast
    background_tasks.add_task(handle_stripe_event, event)
    return {"status": "received"}

async def handle_stripe_event(event: dict):
    handlers = {
        "payment_intent.succeeded": handle_payment_success,
        "customer.subscription.deleted": handle_subscription_cancelled,
        "invoice.payment_failed": handle_payment_failed,
    }
    handler = handlers.get(event["type"])
    if handler:
        await handler(event["data"]["object"])
```

### 3d. AI-Powered Lead Scoring Pipeline

```python
# Trigger: event:lead.created OR event:lead.activity_added
@celery_app.task
async def score_lead(lead_id: str):
    lead = await db.get_lead_with_history(lead_id)
    context = {
        "company_size": lead.contact.company_size,
        "page_views": lead.activity_count,
        "email_opens": lead.email_open_count,
        "deal_value": lead.estimated_value,
        "days_since_created": lead.age_days,
    }
    score = await ai_service.score_lead(context)   # LLM call
    next_action = await ai_service.recommend_action(lead, score)

    await db.update_lead(lead_id, {
        "score": score,
        "next_action": next_action,
        "scored_at": datetime.utcnow()
    })
    await notification_service.notify_owner(lead.assigned_to, lead_id, score)
```

### 3e. Document Processing Pipeline

```python
# Multi-step: Upload → Extract → Embed → Index → Notify
@celery_app.task(chain=True)
def process_document_pipeline(document_id: str):
    return (
        extract_text_from_document.s(document_id) |
        generate_document_embedding.s() |
        index_document_in_search.s() |
        notify_document_ready.s()
    )()
```

---

## Step 4: Event Bus

Define a lightweight domain event system:

```python
# app/events/bus.py
from typing import Callable, Any
import asyncio

_handlers: dict[str, list[Callable]] = {}

def on(event: str):
    """Decorator to register an event handler."""
    def decorator(fn: Callable):
        _handlers.setdefault(event, []).append(fn)
        return fn
    return decorator

async def emit(event: str, payload: dict[str, Any]):
    """Fire an event — handlers run in background."""
    for handler in _handlers.get(event, []):
        asyncio.create_task(handler(payload))

# Registration (in app startup)
# @on("user.created") async def on_user_created(payload): ...
# @on("deal.closed") async def on_deal_closed(payload): ...
```

---

## Step 5: n8n Workflow Definitions (if applicable)

For low-code/no-code workflows, generate n8n JSON workflow definitions:

```json
{
  "name": "Lead Created → Score → Notify",
  "nodes": [
    { "type": "n8n-nodes-base.webhook", "name": "Lead Created Webhook" },
    { "type": "n8n-nodes-base.httpRequest", "name": "Score Lead via API" },
    { "type": "n8n-nodes-base.if", "name": "High Score?" },
    { "type": "n8n-nodes-base.slack", "name": "Notify Sales Team" },
    { "type": "n8n-nodes-base.gmail", "name": "Send Outreach Email" }
  ],
  "connections": { ... }
}
```

---

## Step 6: Observability

Every workflow must have:

```python
# Logging
import structlog
log = structlog.get_logger()
log.info("workflow.started", workflow="score_lead", lead_id=lead_id)
log.info("workflow.completed", workflow="score_lead", lead_id=lead_id, score=score, duration_ms=elapsed)
log.error("workflow.failed", workflow="score_lead", lead_id=lead_id, error=str(e))

# Metrics (track in DB or push to Prometheus)
await db.insert("workflow_runs", {
    "name": "score_lead",
    "status": "success" | "failed",
    "duration_ms": elapsed,
    "payload": payload,
    "result": result,
    "ran_at": datetime.utcnow()
})
```

---

## Handoff

```
## Workflow Handoff
- **Workflows generated**: [list with trigger types]
- **Queue system**: [Celery + Redis / ARQ / BullMQ]
- **Scheduler**: [Celery Beat / pg_cron / node-cron]
- **Event bus**: ✅ Domain event emitter configured
- **Webhook handlers**: [list of external systems]
- **Observability**: Structured logging + workflow_runs table
- **n8n workflows**: [✅ / ❌]
- **Next steps**:
  - dockerfile-generator → containerize worker processes separately
  - unit-integration-tester → mock queue and test workflow logic
```
