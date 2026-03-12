# NeuralHire

NeuralHire is an AI-powered talent intelligence SaaS for boutique recruiting agencies and in-house talent teams. It unifies ATS workflows, candidate pipelines, outreach, client collaboration, and market intelligence into one dark editorial workspace.

## Feature Highlights
- Candidate pipeline management with stage movement and timeline history.
- AI Sourcing Agent with HITL approvals.
- AI Screening Agent for CV extraction and scoring.
- AI Outreach Agent with 3-touch message approvals.
- Market Intelligence chat over uploaded reports with citations.
- Client portal for shortlist review and feedback.
- Reporting dashboard with live metrics and agent status.

## Architecture
```text
[React Frontend] --REST/SSE/WS--> [FastAPI Backend]
      |                                  |
      |                                  +--> [PostgreSQL + pgvector]
      |                                  +--> [Redis]
      |                                  +--> [Celery Worker + Beat]
      |                                  +--> [LangChain/LangGraph AI]
      |                                  +--> [Stripe/Resend/Slack/Google]
      |
      +--> [MCP Server] --tools/resources/prompts--> [Claude Desktop/Code]
```

## Prerequisites
- Docker 24+
- Node 20+
- Python 3.12+

## Quickstart
1. `git clone <repo-url>`
2. `cp backend/.env.example backend/.env`
3. `cp frontend/.env.example frontend/.env`
4. `docker compose up --build`
5. Open `http://localhost:3000`

## Environment Variables

| Name | Description | Example | Required |
|---|---|---|---|
| `DATABASE_URL` | Backend Postgres DSN | `postgresql+asyncpg://postgres:postgres@postgres:5432/neuralhire` | Yes |
| `REDIS_URL` | Redis DSN | `redis://redis:6379/0` | Yes |
| `SECRET_KEY` | JWT signing secret | `replace-with-strong-secret` | Yes |
| `CORS_ORIGINS` | Allowed frontend origins | `["http://localhost:5173"]` | Yes |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | `...apps.googleusercontent.com` | No |
| `GOOGLE_CLIENT_SECRET` | Google OAuth secret | `...` | No |
| `GOOGLE_REDIRECT_URI` | OAuth callback URL | `http://localhost:8000/api/v1/auth/google/callback` | No |
| `STRIPE_SECRET_KEY` | Stripe secret key | `sk_test_...` | No |
| `RESEND_API_KEY` | Resend API key | `re_...` | No |
| `SLACK_BOT_TOKEN` | Slack app token | `xoxb-...` | No |
| `VITE_API_BASE_URL` | Frontend API base | `http://localhost:8000/api/v1` | Yes |
| `VITE_WS_URL` | Frontend dashboard WS URL | `ws://localhost:8000/ws/dashboard` | Yes |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key | `pk_test_...` | No |
| `VITE_GOOGLE_CLIENT_ID` | Google client id for frontend | `...apps.googleusercontent.com` | No |

## Agent Usage Guide
- `sourcing_agent`: "Find staff backend engineers with Rust experience in Berlin."
- `screening_agent`: "Screen this uploaded CV against Senior Platform Engineer requirements."
- `outreach_agent`: "Draft outreach for Ava Cole for Founding Backend role with concise tone."
- `market_intel_agent`: "What is the median salary for Staff Engineers in Berlin in 2026?"

## Deployment (Hetzner VPS)
1. Provision Ubuntu 24 LTS on Hetzner CX41.
2. Install Docker and Docker Compose plugin.
3. Clone repository to `/opt/neuralhire`.
4. Configure production `.env` values.
5. Set DNS A record to VPS IP and terminate TLS at reverse proxy.
6. Run `docker compose -f docker-compose.prod.yml pull`.
7. Run `docker compose -f docker-compose.prod.yml up -d`.

## Notes
- Dark mode is primary theme.
- All API responses use `{ data, meta, error }` envelope.
- Agent streams are available through SSE endpoints.
