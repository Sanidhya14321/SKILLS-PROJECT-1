import { AgentStreamPanel } from '@/components/agents/AgentStreamPanel';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { StatCard } from '@/components/ui/StatCard';

export function DashboardPage(): JSX.Element {
  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <SectionHeading eyebrow="Overview" title="Recruiting operations at a glance" subtitle="Track velocity, active agents, and revenue-sensitive pipeline moments." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '16px' }}>
        <StatCard label="Active Jobs" value="24" change="+4 this week" />
        <StatCard label="Candidates" value="183" change="+27 new profiles" />
        <StatCard label="Offers Sent" value="11" change="2 awaiting signature" />
        <StatCard label="Placements" value="$148k" change="forecast locked" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '16px' }}>
        <Card>
          <strong style={{ fontFamily: 'var(--font-display)', display: 'block', marginBottom: '14px' }}>Pipeline Velocity</strong>
          <div style={{ display: 'grid', gap: '10px' }}>
            {['Applied', 'Screened', 'Interviewed', 'Offer'].map((stage, index) => (
              <div key={stage} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 60px', gap: '12px', alignItems: 'center' }}>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px' }}>{stage}</span>
                <div style={{ height: '10px', background: 'rgba(255,255,255,0.05)' }}>
                  <div style={{ width: `${35 + index * 14}%`, height: '100%', background: 'var(--color-primary-500)' }} />
                </div>
                <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--color-text-muted)' }}>{3 + index}d</span>
              </div>
            ))}
          </div>
        </Card>
        <AgentStreamPanel />
      </div>
    </div>
  );
}
