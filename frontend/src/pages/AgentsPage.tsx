import { AgentStreamPanel } from '@/components/agents/AgentStreamPanel';
import { HITLApprovalCard } from '@/components/agents/HITLApprovalCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function AgentsPage(): JSX.Element {
  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <SectionHeading eyebrow="Agents" title="Launch and supervise recruiter AI" subtitle="Run sourcing, screening, outreach, and market intelligence flows with live event playback." />
      <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: '16px' }}>
        <Card>
          <div style={{ display: 'grid', gap: '12px' }}>
            <select style={fieldStyle}><option>Sourcing Agent</option><option>Screening Agent</option><option>Outreach Agent</option><option>Market Intelligence Agent</option></select>
            <textarea style={{ ...fieldStyle, minHeight: '140px' }} defaultValue="Find staff-level backend engineers with Rust and startup experience in Europe." />
            <Button>Launch Agent</Button>
          </div>
        </Card>
        <AgentStreamPanel />
      </div>
      <HITLApprovalCard />
    </div>
  );
}

const fieldStyle: React.CSSProperties = {
  background: 'var(--color-background)',
  color: 'var(--color-text)',
  border: '1px solid var(--color-border)',
  padding: '14px',
};
