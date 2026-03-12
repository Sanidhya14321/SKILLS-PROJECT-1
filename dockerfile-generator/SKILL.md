---
name: dockerfile-generator
description: >
  Generates optimized, production-ready Dockerfiles, docker-compose configurations, and
  container orchestration setups for web applications.
  Trigger this skill when the user says "containerize this", "write a Dockerfile",
  "make a docker-compose", "deploy with Docker", "set up containers", "add a Dockerfile",
  "make this production-ready", "prepare for deployment", "set up CI/CD", or any request
  involving Docker, containers, Kubernetes, or deployment preparation.
  Always run this skill AFTER backend-crm, frontend-design, and workflow-generator have
  defined what services need to run.
---

# Dockerfile Generator Skill

Generates **minimal, secure, multi-stage, production-grade** Docker configurations.
Prioritizes: small image size → fast build cache → security → reproducibility.

---

## Step 1: Service Inventory

Before generating any Dockerfile, list all services to containerize:

```
[ ] Frontend      — React/Vite SPA (Nginx static serving)
[ ] Backend API   — FastAPI / Node / Django
[ ] Worker        — Celery / ARQ background jobs
[ ] Scheduler     — Celery Beat / cron
[ ] Database      — PostgreSQL (dev only; use managed DB in prod)
[ ] Cache/Queue   — Redis
[ ] Reverse Proxy — Nginx (prod) / Traefik
[ ] MCP Server    — Node.js MCP server (if applicable)
[ ] ML Service    — GPU inference service (if applicable)
```

---

## Step 2: Dockerfile Patterns

### 2a. Python Backend (FastAPI) — Multi-Stage

```dockerfile
# syntax=docker/dockerfile:1
FROM python:3.12-slim AS base

# Security: run as non-root
RUN groupadd -r appuser && useradd -r -g appuser appuser

WORKDIR /app

# Install system deps (cached layer)
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev curl \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# ---- Dependencies layer (cached unless requirements.txt changes) ----
FROM base AS deps
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

# ---- Production image ----
FROM base AS production

COPY --from=deps /usr/local/lib/python3.12 /usr/local/lib/python3.12
COPY --from=deps /usr/local/bin /usr/local/bin

COPY --chown=appuser:appuser . .

USER appuser

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/health || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", \
     "--workers", "4", "--no-access-log"]
```

### 2b. Node.js Backend — Multi-Stage

```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS production
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY package.json .
USER appuser
EXPOSE 3000
HEALTHCHECK --interval=30s CMD curl -f http://localhost:3000/health || exit 1
CMD ["node", "dist/index.js"]
```

### 2c. React Frontend (Vite) — Static with Nginx

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

FROM nginx:alpine AS production
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=30s CMD curl -f http://localhost/health || exit 1
CMD ["nginx", "-g", "daemon off;"]
```

`nginx.conf`:
```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header Referrer-Policy strict-origin-when-cross-origin;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' fonts.googleapis.com; font-src fonts.gstatic.com;";

    # Gzip
    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;

    # Cache static assets
    location ~* \.(js|css|png|jpg|svg|ico|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Health check endpoint
    location /health { return 200 "OK"; add_header Content-Type text/plain; }
}
```

### 2d. Celery Worker

```dockerfile
FROM python:3.12-slim AS production
# (same base setup as backend)
# Different CMD:
CMD ["celery", "-A", "app.workers.celery_app", "worker", \
     "--loglevel=info", "--concurrency=4", "--max-tasks-per-child=1000"]
```

### 2e. MCP Server (Node.js)

```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS production
RUN adduser -S mcpuser
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
USER mcpuser
EXPOSE 3001
CMD ["node", "dist/index.js"]
```

---

## Step 3: docker-compose.yml (Development)

```yaml
# docker-compose.yml — Development environment
version: "3.9"

services:
  postgres:
    image: pgvector/pgvector:pg16  # or postgres:16-alpine if no vector needed
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-dev}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-devpass}
      POSTGRES_DB: ${POSTGRES_DB:-appdb}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports: ["5432:5432"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U dev"]
      interval: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    ports: ["6379:6379"]
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s

  backend:
    build: { context: ./backend, target: production }
    env_file: ./backend/.env
    environment:
      DATABASE_URL: postgresql://dev:devpass@postgres:5432/appdb
      REDIS_URL: redis://redis:6379
    ports: ["8000:8000"]
    depends_on:
      postgres: { condition: service_healthy }
      redis: { condition: service_healthy }
    volumes:
      - ./backend:/app  # Hot reload in dev
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  worker:
    build: { context: ./backend, target: production }
    env_file: ./backend/.env
    environment:
      DATABASE_URL: postgresql://dev:devpass@postgres:5432/appdb
      REDIS_URL: redis://redis:6379
    depends_on:
      - redis
      - postgres
    command: celery -A app.workers.celery_app worker --loglevel=info

  frontend:
    build:
      context: ./frontend
      args:
        VITE_API_BASE_URL: http://localhost:8000
    ports: ["3000:80"]
    depends_on: [backend]

volumes:
  postgres_data:
  redis_data:
```

---

## Step 4: docker-compose.prod.yml (Production Overrides)

```yaml
# docker-compose.prod.yml
version: "3.9"
services:
  backend:
    image: registry.example.com/myapp-backend:${GIT_SHA}
    restart: unless-stopped
    # No volumes mount in prod — baked into image
    volumes: []
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4

  worker:
    image: registry.example.com/myapp-backend:${GIT_SHA}
    restart: unless-stopped
    deploy:
      replicas: 2

  frontend:
    image: registry.example.com/myapp-frontend:${GIT_SHA}
    restart: unless-stopped
    # Use external managed DB and Redis in prod — no postgres/redis services here
```

---

## Step 5: CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/deploy.yml
name: Build & Deploy

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Login to registry
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build & push backend
        uses: docker/build-push-action@v5
        with:
          context: ./backend
          target: production
          push: true
          tags: ghcr.io/${{ github.repository }}/backend:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Build & push frontend
        uses: docker/build-push-action@v5
        with:
          context: ./frontend
          target: production
          push: true
          tags: ghcr.io/${{ github.repository }}/frontend:${{ github.sha }}
          build-args: VITE_API_BASE_URL=${{ vars.VITE_API_BASE_URL }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Deploy via SSH
        uses: appleboy/ssh-action@v1
        with:
          host: ${{ secrets.DEPLOY_HOST }}
          username: deploy
          key: ${{ secrets.DEPLOY_KEY }}
          script: |
            cd /opt/myapp
            export GIT_SHA=${{ github.sha }}
            docker compose -f docker-compose.yml -f docker-compose.prod.yml pull
            docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
            docker system prune -f
```

---

## Step 6: Security Checklist

- [ ] Non-root user in every container
- [ ] No secrets in Dockerfile — all via env vars at runtime
- [ ] Multi-stage builds — no dev dependencies in final image
- [ ] `.dockerignore` excludes: `.env`, `node_modules`, `.git`, `tests/`, `*.md`
- [ ] Healthcheck defined on every service
- [ ] `restart: unless-stopped` on all prod services
- [ ] Read-only filesystem where possible (`read_only: true` in compose)
- [ ] Resource limits set in prod compose (`mem_limit`, `cpus`)

---

## Handoff

```
## Docker Handoff
- **Services containerized**: [list]
- **Base images**: [list with versions]
- **Multi-stage**: ✅ Build vs Production layers separated
- **docker-compose.yml**: ✅ Dev environment
- **docker-compose.prod.yml**: ✅ Production overrides
- **GitHub Actions CI/CD**: ✅ Build + push + deploy pipeline
- **Estimated image sizes**: backend ~150MB, frontend ~25MB
- **Next step**: unit-integration-tester → run tests inside containers before deploy.
```
