import { Route, Routes, Navigate } from 'react-router-dom';

import { AppShell } from '@/layouts/AppShell';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { JobsPage } from '@/pages/JobsPage';
import { CandidatesPage } from '@/pages/CandidatesPage';
import { PipelinePage } from '@/pages/PipelinePage';
import { OutreachPage } from '@/pages/OutreachPage';
import { MarketIntelPage } from '@/pages/MarketIntelPage';
import { AgentsPage } from '@/pages/AgentsPage';
import { ClientsPage } from '@/pages/ClientsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ClientPortalPage } from '@/pages/ClientPortalPage';
import { useAuthStore } from '@/stores/authStore';

function ProtectedRoute({ children }: { children: JSX.Element }): JSX.Element {
  const accessToken = useAuthStore((s) => s.accessToken);
  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export function AppRouter(): JSX.Element {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/client-portal" element={<ClientPortalPage />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="jobs" element={<JobsPage />} />
        <Route path="candidates" element={<CandidatesPage />} />
        <Route path="pipeline/:jobId" element={<PipelinePage />} />
        <Route path="outreach" element={<OutreachPage />} />
        <Route path="market-intel" element={<MarketIntelPage />} />
        <Route path="agents" element={<AgentsPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
