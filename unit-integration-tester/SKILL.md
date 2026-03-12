---
name: unit-integration-tester
description: >
  Generates comprehensive unit tests, integration tests, end-to-end tests, and test infrastructure
  for all layers of a web application — backend APIs, frontend components, workflows, and ML services.
  Trigger this skill when the user says "write tests", "add unit tests", "test this function",
  "write integration tests", "set up pytest", "add Vitest tests", "test the API", "test the frontend",
  "write E2E tests", "add test coverage", "test this workflow", or any request involving
  testing, test infrastructure, or code quality validation. Always run this skill AFTER
  backend-crm, frontend-design, ml-integrator, and workflow-generator have generated code to test.
---

# Unit & Integration Tester Skill

Generates **production-grade test suites** covering all application layers.
Goal: ≥80% line coverage, 100% coverage of critical paths (auth, payments, data mutations).

---

## Step 1: Test Inventory

Before generating tests, catalog what exists:

```
[ ] Backend routes      → Integration tests (HTTP requests against real DB)
[ ] Backend services    → Unit tests (mocked dependencies)
[ ] Background workers  → Unit tests (mocked queue + DB)
[ ] Frontend components → Unit tests (Vitest + Testing Library)
[ ] Frontend hooks      → Unit tests (renderHook)
[ ] E2E flows           → Playwright tests
[ ] ML services         → Unit tests with mocked LLM responses
[ ] MCP tools           → Unit tests per tool
```

---

## Step 2: Backend Testing (Python / pytest)

### Test Infrastructure

```python
# tests/conftest.py
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.core.database import Base, get_db
from app.core.security import create_access_token

# Use a separate test database (in-memory SQLite or test Postgres)
TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"

@pytest_asyncio.fixture(scope="function")
async def db_session():
    engine = create_async_engine(TEST_DATABASE_URL)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
    async with async_session() as session:
        yield session
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

@pytest_asyncio.fixture(scope="function")
async def client(db_session):
    app.dependency_overrides[get_db] = lambda: db_session
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test"
    ) as ac:
        yield ac
    app.dependency_overrides.clear()

@pytest_asyncio.fixture
async def auth_headers(db_session):
    """Create a test user and return auth headers."""
    user = await create_test_user(db_session)
    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {"Authorization": f"Bearer {token}"}

# Factories
async def create_test_user(db, **kwargs):
    from app.models.user import User
    from app.core.security import hash_password
    user = User(
        email=kwargs.get("email", "test@example.com"),
        password_hash=hash_password("testpassword123"),
        role=kwargs.get("role", "MEMBER"),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user
```

### Route Integration Tests

```python
# tests/api/test_auth.py
import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
class TestAuthRoutes:
    async def test_register_success(self, client: AsyncClient):
        response = await client.post("/api/v1/auth/register", json={
            "email": "new@example.com",
            "password": "SecurePass123!",
            "first_name": "Test",
            "last_name": "User"
        })
        assert response.status_code == 201
        data = response.json()["data"]
        assert data["email"] == "new@example.com"
        assert "password" not in data  # Never expose password

    async def test_register_duplicate_email(self, client: AsyncClient, db_session):
        await create_test_user(db_session, email="existing@example.com")
        response = await client.post("/api/v1/auth/register", json={
            "email": "existing@example.com",
            "password": "SecurePass123!",
        })
        assert response.status_code == 409

    async def test_login_success(self, client: AsyncClient, db_session):
        await create_test_user(db_session, email="login@example.com")
        response = await client.post("/api/v1/auth/login", json={
            "email": "login@example.com",
            "password": "testpassword123"
        })
        assert response.status_code == 200
        assert "access_token" in response.json()["data"]

    async def test_login_wrong_password(self, client: AsyncClient, db_session):
        await create_test_user(db_session)
        response = await client.post("/api/v1/auth/login", json={
            "email": "test@example.com",
            "password": "wrongpassword"
        })
        assert response.status_code == 401

    async def test_protected_route_requires_auth(self, client: AsyncClient):
        response = await client.get("/api/v1/contacts")
        assert response.status_code == 401

    async def test_protected_route_with_auth(self, client: AsyncClient, auth_headers):
        response = await client.get("/api/v1/contacts", headers=auth_headers)
        assert response.status_code == 200
```

### CRUD Resource Tests

```python
# tests/api/test_contacts.py — Template for any CRM resource
@pytest.mark.asyncio
class TestContactsCRUD:
    async def test_list_empty(self, client, auth_headers):
        r = await client.get("/api/v1/contacts", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["data"] == []
        assert r.json()["meta"]["total"] == 0

    async def test_create(self, client, auth_headers):
        r = await client.post("/api/v1/contacts", headers=auth_headers, json={
            "first_name": "Jane", "last_name": "Doe", "email": "jane@example.com"
        })
        assert r.status_code == 201
        assert r.json()["data"]["email"] == "jane@example.com"

    async def test_create_invalid_email(self, client, auth_headers):
        r = await client.post("/api/v1/contacts", headers=auth_headers, json={
            "first_name": "Jane", "email": "not-an-email"
        })
        assert r.status_code == 422

    async def test_get_one(self, client, auth_headers, db_session):
        contact = await create_test_contact(db_session)
        r = await client.get(f"/api/v1/contacts/{contact.id}", headers=auth_headers)
        assert r.status_code == 200

    async def test_update(self, client, auth_headers, db_session):
        contact = await create_test_contact(db_session)
        r = await client.patch(f"/api/v1/contacts/{contact.id}",
                               headers=auth_headers, json={"first_name": "Updated"})
        assert r.status_code == 200
        assert r.json()["data"]["first_name"] == "Updated"

    async def test_delete_soft(self, client, auth_headers, db_session):
        contact = await create_test_contact(db_session)
        r = await client.delete(f"/api/v1/contacts/{contact.id}", headers=auth_headers)
        assert r.status_code == 204
        # Verify soft delete — record exists but deleted_at is set
        r2 = await client.get(f"/api/v1/contacts/{contact.id}", headers=auth_headers)
        assert r2.status_code == 404

    async def test_pagination(self, client, auth_headers, db_session):
        for i in range(25):
            await create_test_contact(db_session, email=f"contact{i}@test.com")
        r = await client.get("/api/v1/contacts?page=1&limit=10", headers=auth_headers)
        assert len(r.json()["data"]) == 10
        assert r.json()["meta"]["total"] == 25
        assert r.json()["meta"]["pages"] == 3
```

### Service Unit Tests (Mocked)

```python
# tests/services/test_email_service.py
from unittest.mock import AsyncMock, patch

@pytest.mark.asyncio
async def test_send_welcome_email():
    with patch("app.services.email_service.resend.Emails.send") as mock_send:
        mock_send.return_value = {"id": "mock-email-id"}
        result = await email_service.send_welcome_email("user@example.com", "Test User")
        mock_send.assert_called_once()
        call_args = mock_send.call_args[1]
        assert call_args["to"] == ["user@example.com"]
        assert "welcome" in call_args["subject"].lower()

# tests/services/test_ai_service.py — Mock LLM responses
@pytest.mark.asyncio
async def test_lead_scoring():
    mock_response = MagicMock()
    mock_response.content = [MagicMock(text='{"score": 78, "reasoning": "High engagement"}')]

    with patch("app.services.ai_service.client.messages.create", return_value=mock_response):
        result = await ai_service.score_lead({"company_size": 50, "page_views": 20})
        assert result["score"] == 78
        assert 0 <= result["score"] <= 100
```

---

## Step 3: Frontend Testing (Vitest + Testing Library)

### Setup

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/tests/setup.ts',
    coverage: { provider: 'v8', thresholds: { lines: 80 } }
  }
});

// src/tests/setup.ts
import '@testing-library/jest-dom';
import { server } from './mocks/server';
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### MSW API Mocking

```typescript
// src/tests/mocks/handlers.ts
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('/api/v1/contacts', () =>
    HttpResponse.json({
      data: [{ id: '1', first_name: 'Jane', last_name: 'Doe', email: 'jane@example.com' }],
      meta: { total: 1, page: 1, limit: 20, pages: 1 }
    })
  ),
  http.post('/api/v1/auth/login', async ({ request }) => {
    const body = await request.json() as any;
    if (body.email === 'test@example.com' && body.password === 'correct') {
      return HttpResponse.json({ data: { access_token: 'mock-token', user: { id: '1' } } });
    }
    return HttpResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }),
];
```

### Component Tests

```typescript
// src/tests/components/ContactCard.test.tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContactCard } from '../components/ContactCard';

describe('ContactCard', () => {
  const mockContact = { id: '1', first_name: 'Jane', last_name: 'Doe', email: 'jane@example.com' };

  it('renders contact name and email', () => {
    render(<ContactCard contact={mockContact} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('jane@example.com')).toBeInTheDocument();
  });

  it('calls onEdit when edit button is clicked', async () => {
    const onEdit = vi.fn();
    render(<ContactCard contact={mockContact} onEdit={onEdit} onDelete={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /edit/i }));
    expect(onEdit).toHaveBeenCalledWith(mockContact);
  });

  it('shows confirmation before delete', async () => {
    const onDelete = vi.fn();
    render(<ContactCard contact={mockContact} onEdit={vi.fn()} onDelete={onDelete} />);
    await userEvent.click(screen.getByRole('button', { name: /delete/i }));
    expect(screen.getByText(/are you sure/i)).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled(); // Not called until confirmed
  });
});
```

---

## Step 4: End-to-End Tests (Playwright)

```typescript
// e2e/auth.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('user can log in and see dashboard', async ({ page }) => {
    await page.goto('/login');
    await page.fill('[name="email"]', 'test@example.com');
    await page.fill('[name="password"]', 'testpassword123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL('/dashboard');
    await expect(page.locator('h1')).toContainText('Dashboard');
  });

  test('shows error on wrong credentials', async ({ page }) => {
    await page.goto('/login');
    await page.fill('[name="email"]', 'wrong@example.com');
    await page.fill('[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    await expect(page.locator('[role="alert"]')).toContainText('Invalid credentials');
  });
});

// e2e/contacts.spec.ts
test('user can create and view a contact', async ({ page }) => {
  await loginAs(page, 'admin@example.com');
  await page.goto('/contacts');
  await page.click('text=Add Contact');
  await page.fill('[name="first_name"]', 'Jane');
  await page.fill('[name="last_name"]', 'Doe');
  await page.fill('[name="email"]', 'jane@test.com');
  await page.click('button[type="submit"]');
  await expect(page.locator('text=Jane Doe')).toBeVisible();
});
```

---

## Step 5: Coverage Requirements

| Layer | Minimum Coverage | Critical Paths |
|---|---|---|
| Auth routes | 100% | Login, register, token refresh, logout |
| Payment routes | 100% | Charge, refund, webhook handling |
| Data mutation routes | 90% | Create, update, delete |
| Read routes | 80% | List, get, search |
| Frontend forms | 90% | Validation, submission, error states |
| Background workers | 80% | Success path, failure + retry |
| ML services | 70% | With mocked LLM responses |

---

## Step 6: Test Commands

```json
// package.json (frontend)
{
  "scripts": {
    "test": "vitest",
    "test:coverage": "vitest --coverage",
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui"
  }
}
```

```makefile
# Makefile (backend)
test:
    pytest tests/ -v --cov=app --cov-report=term-missing --cov-fail-under=80

test-fast:
    pytest tests/ -v -x --ignore=tests/e2e

test-integration:
    pytest tests/api/ -v --db=postgres  # Use real Postgres, not SQLite
```

---

## Handoff

```
## Test Suite Handoff
- **Backend tests**: pytest — [N] test files, [N] test cases
- **Coverage target**: ≥80% lines, 100% on auth + payments
- **Frontend tests**: Vitest + Testing Library — [N] component tests
- **API mocking**: MSW (Mock Service Worker) ✅
- **E2E tests**: Playwright — [N] flows covered
- **CI integration**: Tests run on every PR via GitHub Actions
- **Test commands**: `make test` (backend) / `npm test` (frontend)
- **Next step**: All tests pass → dockerfile-generator → deploy.
```
