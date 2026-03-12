# Copilot Skill System — Master Orchestration Guide

This document defines how all 10 skills work together to generate a complete web application
from a single prompt. Read this when planning a full project build.

---

## The 10 Skills

| # | Skill | Purpose | Trigger keywords |
|---|---|---|---|
| 1 | `website-scraper` | Extract brand/structure from a reference URL | "use this site", "based on", URL provided |
| 2 | `themes-generator` | Design system, color palette, typography tokens | "theme", "style", "brand", "design tokens" |
| 3 | `frontend-design` | UI components, pages, layouts | "frontend", "UI", "component", "page" |
| 4 | `backend-crm` | API, database schema, auth, CRUD | "backend", "API", "database", "schema" |
| 5 | `ml-integrator` | LLM, embeddings, semantic search, AI features | "AI", "smart search", "chatbot", "ML" |
| 6 | `mcp-creator` | MCP servers exposing tools to AI agents | "MCP", "tool", "Claude tool", "agent" |
| 7 | `app-integration` | Wire frontend + backend + auth + state | "connect", "integrate", "wire up", "end-to-end" |
| 8 | `workflow-generator` | Background jobs, automations, webhooks, pipelines | "automate", "schedule", "trigger", "pipeline" |
| 9 | `dockerfile-generator` | Docker, docker-compose, CI/CD | "deploy", "Docker", "containerize", "production" |
| 10 | `unit-integration-tester` | Tests for all layers | "test", "coverage", "pytest", "Vitest" |

---

## Standard Build Order

For a full application from a single prompt, execute skills in this sequence:

```
Phase 0: Discovery (optional, if URL provided)
  └─ website-scraper → scrape-report.json

Phase 1: Design System
  └─ themes-generator → design-tokens.css + theme.json

Phase 2: Backend First
  └─ backend-crm → API routes + DB schema + auth

Phase 3: Frontend
  └─ frontend-design → components + pages (consumes theme tokens)

Phase 4: AI Features (if applicable)
  └─ ml-integrator → LLM service + embeddings + frontend AI components

Phase 5: Automations
  └─ workflow-generator → background jobs + webhooks + event bus

Phase 6: Integration
  └─ app-integration → API client + auth store + React Query hooks + env config

Phase 7: MCP Layer (if agent-facing)
  └─ mcp-creator → MCP server exposing backend as tools

Phase 8: Testing
  └─ unit-integration-tester → pytest + Vitest + Playwright E2E

Phase 9: Deployment
  └─ dockerfile-generator → Dockerfiles + docker-compose + GitHub Actions
```

---

## Prompt Template for Full Website Generation

Use this template to generate a complete application from one prompt:

```
Build a complete [TYPE] web application with the following requirements:

**Project**: [Name + one-line description]
**Reference**: [URL to scrape, or "no reference"]
**Industry**: [e.g. SaaS / e-commerce / healthcare]
**Users**: [who uses it, their roles]

**Core Features**:
- [Feature 1]
- [Feature 2]
- [Feature 3]

**Data Entities**: [Users, Products, Orders, etc.]
**Auth**: [email/password, Google OAuth, magic link]
**AI Features**: [semantic search, chatbot, auto-classification, none]
**Integrations**: [Stripe, Resend, Slack, etc.]
**Deploy target**: [Docker / Vercel / AWS / bare metal]

**Design mood**: [minimal, bold, luxury, playful, editorial, etc.]
**Dark mode**: [yes / no / both]

Generate the complete application following the copilot skill pipeline.
```

---

## Data Flow Between Skills

```
website-scraper
  ├─→ themes-generator    (brand.palette, brand.fonts, brand.mood)
  ├─→ frontend-design     (layout, sections, components)
  └─→ backend-crm         (data_models, pricing_tiers, sitemap)

themes-generator
  └─→ frontend-design     (design-tokens.css, theme.json)

backend-crm
  ├─→ app-integration     (endpoint list, auth scheme, response shapes)
  ├─→ workflow-generator  (domain events, entity hooks)
  └─→ unit-integration-tester (routes, services to test)

frontend-design
  ├─→ app-integration     (components to wire up, pages that need API data)
  └─→ unit-integration-tester (components to test)

ml-integrator
  ├─→ app-integration     (AI endpoint URLs, streaming SSE setup)
  └─→ backend-crm         (ai_usage table, embedding columns)

workflow-generator
  ├─→ dockerfile-generator (worker + scheduler services to containerize)
  └─→ unit-integration-tester (workers to test)

app-integration
  └─→ unit-integration-tester (hooks, forms, auth flow to test)

mcp-creator
  └─→ dockerfile-generator (MCP server to containerize)

unit-integration-tester
  └─→ dockerfile-generator (test stage in Dockerfile, CI/CD test step)
```

---

## Project Filesystem Output

After all skills run, the project should look like:

```
project-root/
  frontend/                    # frontend-design + themes-generator + app-integration
    src/
      components/
      layouts/
      pages/
      hooks/                   # app-integration React Query hooks
      stores/                  # app-integration Zustand auth store
      lib/
        api.ts                 # app-integration API client
      styles/
        design-tokens.css      # themes-generator output
      tests/                   # unit-integration-tester
    public/
    index.html
    vite.config.ts
    vitest.config.ts
    tailwind.config.js         # themes-generator output
    e2e/                       # unit-integration-tester Playwright
    Dockerfile                 # dockerfile-generator
    nginx.conf                 # dockerfile-generator

  backend/                     # backend-crm + ml-integrator + workflow-generator
    app/
      api/v1/routes/
      core/
      models/
      schemas/
      services/
        ai_service.py          # ml-integrator
        email_service.py       # workflow-generator
      workers/                 # workflow-generator
      migrations/
    tests/                     # unit-integration-tester
    Dockerfile                 # dockerfile-generator
    requirements.txt
    .env.example               # app-integration

  mcp-server/                  # mcp-creator (if applicable)
    src/
      tools/
      resources/
      prompts/
    Dockerfile

  scrape-report.json           # website-scraper output
  theme.json                   # themes-generator output
  docker-compose.yml           # dockerfile-generator
  docker-compose.prod.yml      # dockerfile-generator
  .github/workflows/deploy.yml # dockerfile-generator
  README.md
```
