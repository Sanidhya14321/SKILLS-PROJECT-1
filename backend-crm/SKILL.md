---
name: backend-crm
description: >
  Designs and generates complete backend systems including REST/GraphQL APIs, CRM data models,
  database schemas, ORM models, authentication, and CRUD operations.
  Trigger this skill when the user asks to "build the backend", "design the database",
  "create an API", "set up authentication", "model the data", "build a CRM", "create endpoints",
  "design the schema", or any request involving server-side logic, databases, or APIs.
  Output integrates with app-integration (for frontend wiring), workflow-generator (for automations),
  and dockerfile-generator (for containerization). Always use this skill for all backend work.
---

# Backend CRM & Database Design Skill

Generates production-ready backend systems: API server, database schema, ORM models,
authentication, and CRM data structures. Designed to pair with `app-integration` and `workflow-generator`.

---

## Step 1: Gather Requirements

Extract from project brief or scrape-report.json (if available):

| Requirement | Questions |
|---|---|
| **Stack** | Node/Express, FastAPI, Django, NestJS, Go? Default: **FastAPI (Python)** |
| **Database** | PostgreSQL (default), MySQL, MongoDB, SQLite |
| **Auth** | JWT, OAuth2 (Google/GitHub), magic link, API keys |
| **CRM entities** | Users, Organizations, Leads, Contacts, Deals, Products, Orders, Invoices? |
| **API style** | REST (default), GraphQL, tRPC |
| **Multi-tenancy** | Single tenant or multi-tenant (row-level or schema-level)? |
| **File storage** | Local, S3, Cloudflare R2? |

---

## Step 2: Data Modeling

### Core CRM Entities (generate all that apply)

```sql
-- Always include these base fields on every table:
id          UUID PRIMARY KEY DEFAULT gen_random_uuid()
created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
deleted_at  TIMESTAMPTZ  -- soft delete
```

#### Standard CRM Schema

```sql
-- Users & Auth
users (id, email, password_hash, role, org_id, avatar_url, last_login)
sessions (id, user_id, token_hash, expires_at, ip_address, user_agent)
api_keys (id, user_id, key_hash, name, scopes[], expires_at)

-- Organizations (multi-tenant)
organizations (id, name, slug, plan, seats, settings jsonb)
org_members (org_id, user_id, role, invited_by, accepted_at)

-- CRM Core
contacts (id, org_id, first_name, last_name, email, phone, company, status)
leads (id, org_id, contact_id, source, score, status, assigned_to, notes)
deals (id, org_id, contact_id, title, value, currency, stage, closed_at)
activities (id, org_id, contact_id, deal_id, type, subject, body, due_at)

-- Products & Commerce
products (id, org_id, name, sku, price, currency, stock, category)
orders (id, org_id, contact_id, status, total, currency, items jsonb)
invoices (id, org_id, order_id, status, due_date, pdf_url)

-- Content
posts (id, org_id, author_id, title, slug, body, status, published_at)
media (id, org_id, uploaded_by, url, mime_type, size, alt_text)
```

Generate only the entities relevant to the project. Add project-specific fields as needed.

---

## Step 3: API Design

### Folder Structure (FastAPI default)

```
backend/
  app/
    api/
      v1/
        routes/       # One file per resource (users.py, contacts.py…)
        deps.py       # Shared dependencies (get_db, get_current_user)
    core/
      config.py       # Settings from env vars (pydantic-settings)
      security.py     # JWT, password hashing
      database.py     # SQLAlchemy engine + session
    models/           # SQLAlchemy ORM models
    schemas/          # Pydantic request/response schemas
    services/         # Business logic layer
    workers/          # Background tasks (Celery or ARQ)
    migrations/       # Alembic migration files
  tests/
  .env.example
  requirements.txt
  Dockerfile
```

### Endpoint Conventions

```
GET    /api/v1/{resource}           → list (paginated, filterable)
POST   /api/v1/{resource}           → create
GET    /api/v1/{resource}/{id}      → get one
PUT    /api/v1/{resource}/{id}      → full update
PATCH  /api/v1/{resource}/{id}      → partial update
DELETE /api/v1/{resource}/{id}      → soft delete

Standard query params: ?page=1&limit=20&sort=created_at&order=desc&search=term
Standard response envelope:
{
  "data": [...],
  "meta": { "total": 100, "page": 1, "limit": 20, "pages": 5 },
  "error": null
}
```

---

## Step 4: Authentication

### JWT Auth Flow (default)

```
POST /api/v1/auth/register     → create user, return tokens
POST /api/v1/auth/login        → verify credentials, return tokens
POST /api/v1/auth/refresh      → exchange refresh → new access token
POST /api/v1/auth/logout       → invalidate refresh token
GET  /api/v1/auth/me           → get current user profile
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
```

Rules:
- Access token TTL: 15 minutes
- Refresh token TTL: 7 days, stored in httpOnly cookie
- Passwords: bcrypt with cost factor 12
- Rate limit: 5 failed logins per 15 min per IP

### Role-Based Access Control (RBAC)

```
Roles: SUPER_ADMIN > ORG_ADMIN > MEMBER > VIEWER > PUBLIC
Each route decorated with: @require_role(["ADMIN", "MEMBER"])
Row-level: Always filter queries by org_id from JWT claims
```

---

## Step 5: Database Best Practices

- Always use **UUIDs** as primary keys (not sequential integers).
- All tables get `created_at`, `updated_at`, `deleted_at` (soft delete).
- Add indexes on: `org_id`, `email`, `slug`, foreign keys, `status`, `created_at`.
- Use **JSONB** columns for flexible metadata/settings (not `TEXT` for structured data).
- All monetary values stored as **integers** (cents), never floats.
- Generate Alembic migrations — never `CREATE TABLE` in application code.

---

## Step 6: Output Checklist

- [ ] `models/` — SQLAlchemy ORM models for all entities
- [ ] `schemas/` — Pydantic schemas (Create, Update, Response variants)
- [ ] `routes/` — All CRUD endpoints for each resource
- [ ] `services/` — Business logic extracted from routes
- [ ] `migrations/` — Alembic initial migration
- [ ] `core/security.py` — JWT + password hashing
- [ ] `core/config.py` — Pydantic settings from `.env`
- [ ] `.env.example` — All required environment variables documented
- [ ] `tests/` — Pytest fixtures + basic CRUD tests (→ hand off to unit-integration-tester)

---

## Handoff

```
## Backend Handoff
- **Stack**: [framework] + [database]
- **Entities generated**: [list]
- **Auth**: [JWT/OAuth2] with RBAC roles: [list]
- **API base**: /api/v1/
- **Endpoints**: [count] endpoints across [count] resources
- **Next steps**:
  - app-integration → wire frontend to these endpoints
  - workflow-generator → add event-driven automations
  - dockerfile-generator → containerize this service
  - unit-integration-tester → write full test suite
```
