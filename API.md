# NeuralHire API Reference

Base URL: `/api/v1`

All endpoints return envelope:
```json
{
  "data": {},
  "meta": { "total": 1, "page": 1, "limit": 1, "pages": 1 },
  "error": null
}
```

## Auth

### POST /auth/register
- Auth: Public
- Request:
```json
{ "email": "user@example.com", "password": "Password123!", "org_name": "Acme", "role": "AGENCY_ADMIN" }
```
- Response: access token and user_id.
- Curl:
```bash
curl -X POST http://localhost:8000/api/v1/auth/register -H 'Content-Type: application/json' -d '{"email":"user@example.com","password":"Password123!","org_name":"Acme"}'
```

### POST /auth/login
- Auth: Public
- Request: `{ "email", "password" }`
- Response: access token.

### POST /auth/google
- Auth: Public
- Request: `{ "id_token" }`
- Response: access token.

### GET /auth/google/callback
- Auth: Public
- Query: `code`, `state`

### POST /auth/refresh
- Auth: Public (refresh cookie or body token)

### POST /auth/logout
- Auth: Optional

### GET /auth/me
- Auth: Bearer access token

### POST /auth/magic-link
- Auth: Bearer; CLIENT_VIEWER flow

## Generic CRUD

### GET /{entity}
- Auth: Bearer
- Supports: `page`, `limit`

### POST /{entity}
- Auth: Bearer (AGENCY_ADMIN/RECRUITER/SUPER_ADMIN)
- Body: object matching entity model

### GET /{entity}/{id}
- Auth: Bearer

### PATCH /{entity}/{id}
- Auth: Bearer (AGENCY_ADMIN/RECRUITER/SUPER_ADMIN)

### DELETE /{entity}/{id}
- Auth: Bearer (AGENCY_ADMIN/RECRUITER/SUPER_ADMIN)
- Soft delete (`deleted_at`)

Entities:
- `organizations`
- `users`
- `jobs`
- `candidates`
- `applications`
- `pipeline_stages`
- `activities`
- `email_sequences`
- `email_messages`
- `clients`
- `comments`
- `documents`
- `market_reports`
- `agent_runs`
- `agent_events`
- `ai_usage`

## AI Endpoints

### POST /ai/extract-cv
- Body: `{ "cv_text": "..." }`

### POST /ai/score
- Body: `{ "candidate_profile": {}, "job_description": "...", "requirements": "..." }`

### POST /ai/market-chat
- Body: `{ "question": "...", "report_snippets": [] }`
- Response: `text/event-stream`

### POST /ai/draft-sequence
- Body: `{ "candidate_profile": {}, "job_context": "...", "sequence_type": "3-touch", "recruiter_tone": "professional" }`

### POST /ai/summarise-timeline
- Body: `{ "activities": [] }`

## Agents

### GET /agents/
- List registered agents + limits + HITL flags

### POST /agents/run
- Auto-route by task text or explicit `agent_name`

### GET /agents/runs
- Paginated run history

### GET /agents/runs/{id}
- Run detail and event replay

### POST /agents/runs/{id}/resume
- Resume HITL with feedback payload

### DELETE /agents/runs/{id}
- Terminate running session

### GET /agents/metrics
- Aggregate runs/day, success rate, avg duration, token/cost stats

### POST /agents/sourcing/run
### POST /agents/sourcing/{session_id}/approve
### POST /agents/screening/run
### POST /agents/outreach/run
### POST /agents/outreach/{session_id}/approve-message
### POST /agents/market-intel/chat

## Webhooks

### POST /webhooks/stripe
- Subscription lifecycle events

### POST /webhooks/resend
- Email open/click/reply events

### POST /webhooks/ats
- Greenhouse / Lever import payload

### POST /webhooks/ats (alias)
- ATS mapping endpoint
