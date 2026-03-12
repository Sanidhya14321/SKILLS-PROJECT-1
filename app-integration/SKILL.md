---
name: app-integration
description: >
  Wires together all project layers — frontend, backend API, authentication, third-party services,
  state management, and environment configuration — into a fully functional, cohesive application.
  Trigger this skill when the user says "connect the frontend to the backend", "integrate the API",
  "wire everything together", "make the app work end-to-end", "connect auth to the UI",
  "set up the API client", "configure CORS", "manage app state", "integrate third-party services",
  or after frontend-design and backend-crm have been run. This is the GLUE skill — always run it
  as the final integration step before testing and deployment.
---

# App Integration Skill

The **integration layer** that connects every other skill's output into a working application.
This skill runs AFTER `frontend-design`, `backend-crm`, and `ml-integrator` have generated their artifacts.

---

## Step 1: Integration Inventory

Before writing any code, collect the outputs of all prior skills:

```
[ ] frontend-design → component library, page routes, design tokens
[ ] backend-crm     → API endpoints list, auth scheme, data models
[ ] ml-integrator   → AI service endpoints (if applicable)
[ ] mcp-creator     → MCP server URL (if applicable)
[ ] themes-generator → CSS tokens, Tailwind config
```

Build an **integration map**:

```
Frontend Route → Backend Endpoint → Auth Required? → Response Shape
/dashboard      GET /api/v1/dashboard/summary   ✅ JWT    { metrics, recent_items }
/contacts       GET /api/v1/contacts            ✅ JWT    { data[], meta{} }
/login          POST /api/v1/auth/login         ❌        { access_token, user }
```

---

## Step 2: API Client Setup

### Generated API Client (TypeScript)

```typescript
// src/lib/api.ts
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  timeout: 30000,
  withCredentials: true, // for httpOnly cookie refresh tokens
});

// Attach access token to every request
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401 && !error.config._retry) {
      error.config._retry = true;
      await useAuthStore.getState().refresh(); // POST /auth/refresh
      return api(error.config);
    }
    return Promise.reject(error);
  }
);

export default api;
```

---

## Step 3: Authentication Integration

### Auth Store (Zustand)

```typescript
// src/stores/authStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      login: async (email, password) => {
        const { data } = await api.post('/api/v1/auth/login', { email, password });
        set({ user: data.user, accessToken: data.access_token });
      },
      logout: async () => {
        await api.post('/api/v1/auth/logout');
        set({ user: null, accessToken: null });
      },
      refresh: async () => {
        const { data } = await api.post('/api/v1/auth/refresh');
        set({ accessToken: data.access_token });
      },
    }),
    { name: 'auth-storage', partialize: (s) => ({ user: s.user }) }
  )
);
```

### Protected Route Component

```tsx
// src/components/ProtectedRoute.tsx
const ProtectedRoute = ({ children, roles = [] }: Props) => {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" replace />;
  if (roles.length && !roles.includes(user.role)) return <Navigate to="/403" replace />;
  return children;
};
```

---

## Step 4: Server State Management

Use **React Query (TanStack Query)** for all server state:

```typescript
// src/hooks/useContacts.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export const useContacts = (filters?: ContactFilters) =>
  useQuery({
    queryKey: ['contacts', filters],
    queryFn: () => api.get('/api/v1/contacts', { params: filters }).then(r => r.data),
    staleTime: 30_000,
  });

export const useCreateContact = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateContactDTO) => api.post('/api/v1/contacts', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
};
```

Generate hooks for every backend resource:
`useContacts`, `useDeals`, `useLeads`, `useProducts`, `useOrders`, etc.

---

## Step 5: Form Handling

```typescript
// Use React Hook Form + Zod for all forms
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const CreateContactSchema = z.object({
  first_name: z.string().min(1, 'Required'),
  last_name: z.string().min(1, 'Required'),
  email: z.string().email('Invalid email'),
  phone: z.string().optional(),
});

const ContactForm = ({ onSuccess }) => {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(CreateContactSchema),
  });
  const { mutate, isPending } = useCreateContact();

  return (
    <form onSubmit={handleSubmit(data => mutate(data, { onSuccess }))}>
      {/* fields */}
    </form>
  );
};
```

---

## Step 6: Real-Time Integration

For features needing live updates (notifications, collaborative editing, live metrics):

```typescript
// src/lib/socket.ts — WebSocket with auto-reconnect
import { io } from 'socket.io-client';

export const socket = io(import.meta.env.VITE_WS_URL, {
  auth: { token: useAuthStore.getState().accessToken },
  reconnectionAttempts: 5,
});

// Usage in component:
useEffect(() => {
  socket.on('deal:updated', (deal) => {
    queryClient.setQueryData(['deals', deal.id], deal);
  });
  return () => { socket.off('deal:updated'); };
}, []);
```

---

## Step 7: Third-Party Integrations

Generate integration stubs for any detected third-party services:

### Payment (Stripe)
```typescript
// backend: POST /api/v1/payments/create-intent → returns client_secret
// frontend: StripeElements wrapper component with client_secret
```

### Email (Resend / SendGrid)
```python
# backend/app/services/email_service.py
import resend
async def send_email(to: str, template: str, data: dict): ...
```

### File Upload (S3 / Cloudflare R2)
```typescript
// Presigned URL flow: POST /api/v1/upload/presign → upload directly from browser → confirm
```

### Analytics (PostHog)
```typescript
import posthog from 'posthog-js';
posthog.init(import.meta.env.VITE_POSTHOG_KEY, { api_host: 'https://app.posthog.com' });
// Capture events: posthog.capture('deal_created', { value: deal.value });
```

---

## Step 8: Environment Configuration

Generate complete `.env` files for all environments:

```bash
# .env.example (frontend)
VITE_API_BASE_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
VITE_POSTHOG_KEY=
VITE_STRIPE_PUBLISHABLE_KEY=

# .env.example (backend)
DATABASE_URL=postgresql://user:pass@localhost:5432/dbname
REDIS_URL=redis://localhost:6379
SECRET_KEY=your-secret-key-min-32-chars
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
STRIPE_SECRET_KEY=
RESEND_API_KEY=
CORS_ORIGINS=["http://localhost:5173"]
```

---

## Step 9: CORS & Security Headers

```python
# backend/app/main.py
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

# Security headers middleware (add via custom middleware or helmet equivalent)
```

---

## Handoff

```
## Integration Handoff
- **API client**: src/lib/api.ts ✅
- **Auth**: Zustand store + Protected routes ✅
- **Server state**: React Query hooks for [N] resources ✅
- **Forms**: React Hook Form + Zod for [N] forms ✅
- **Real-time**: [WebSocket / SSE / none]
- **Third-party**: [list of services integrated]
- **Environments**: .env.example generated for frontend + backend ✅
- **Next step**: Run unit-integration-tester → then dockerfile-generator for deployment.
```
