import { BarChart3, Briefcase, Bot, Building2, LayoutDashboard, Mail, PanelRight, Settings, Users2 } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';

import ThemeToggle from '@/components/theme/ThemeToggle';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/jobs', label: 'Jobs', icon: Briefcase },
  { to: '/candidates', label: 'Candidates', icon: Users2 },
  { to: '/pipeline/demo-job', label: 'Pipeline', icon: PanelRight },
  { to: '/outreach', label: 'Outreach', icon: Mail },
  { to: '/market-intel', label: 'Market Intel', icon: BarChart3 },
  { to: '/agents', label: 'Agents', icon: Bot },
  { to: '/clients', label: 'Clients', icon: Building2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell(): JSX.Element {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', minHeight: '100vh' }}>
      <aside style={{ borderRight: '1px solid var(--color-border)', padding: '24px', background: 'rgba(20,20,20,0.96)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', letterSpacing: '-0.04em' }}>NeuralHire</div>
            <div style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-body)', fontSize: '12px', textTransform: 'uppercase' }}>Recruiting command layer</div>
          </div>
          <ThemeToggle />
        </div>
        <nav style={{ display: 'grid', gap: '8px' }}>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              style={({ isActive }) => ({
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                padding: '12px 14px',
                border: '1px solid ' + (isActive ? 'var(--color-primary-700)' : 'transparent'),
                background: isActive ? 'rgba(15,255,193,0.08)' : 'transparent',
                color: isActive ? 'var(--color-text)' : 'var(--color-text-muted)',
                fontFamily: 'var(--font-body)',
                textTransform: 'uppercase',
                fontSize: '12px',
                letterSpacing: '0.08em',
              })}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main style={{ padding: '24px 28px 40px' }}>
        <Outlet />
      </main>
    </div>
  );
}
