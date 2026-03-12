import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import api from '@/lib/api';

export interface AuthUser {
  id: string;
  email: string;
  role: 'SUPER_ADMIN' | 'AGENCY_ADMIN' | 'RECRUITER' | 'CLIENT_VIEWER';
  org_id: string | null;
}

interface OrgState {
  id: string;
  name: string;
}

interface AuthState {
  user: AuthUser | null;
  org: OrgState | null;
  accessToken: string | null;
  register: (name: string, email: string, password: string, orgName: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setGoogleToken: (token: string) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      org: null,
      accessToken: null,
      register: async (_name, email, password, orgName) => {
        const res = await api.post('/auth/register', {
          email,
          password,
          org_name: orgName,
          role: 'AGENCY_ADMIN',
        });
        set({ accessToken: res.data.data.access_token });
        const me = await api.get('/auth/me');
        set({ user: me.data.data, org: me.data.data.org_id ? { id: me.data.data.org_id, name: orgName } : null });
      },
      login: async (email, password) => {
        const res = await api.post('/auth/login', { email, password });
        set({ accessToken: res.data.data.access_token });
        const me = await api.get('/auth/me');
        set({ user: me.data.data, org: me.data.data.org_id ? { id: me.data.data.org_id, name: 'Organization' } : null });
      },
      logout: async () => {
        await api.post('/auth/logout');
        set({ user: null, org: null, accessToken: null });
      },
      refresh: async () => {
        const res = await api.post('/auth/refresh', {});
        set({ accessToken: res.data.data.access_token });
      },
      setGoogleToken: async (token) => {
        const res = await api.post('/auth/google', { id_token: token });
        set({ accessToken: res.data.data.access_token });
        const me = await api.get('/auth/me');
        set({ user: me.data.data, org: me.data.data.org_id ? { id: me.data.data.org_id, name: 'Organization' } : null });
      },
    }),
    {
      name: 'neuralhire-auth',
      partialize: (state) => ({ user: state.user, org: state.org, accessToken: state.accessToken }),
    },
  ),
);
