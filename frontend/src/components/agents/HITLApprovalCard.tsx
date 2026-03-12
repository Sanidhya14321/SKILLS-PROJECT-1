import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function HITLApprovalCard(): JSX.Element {
  return (
    <Card>
      <div style={{ display: 'grid', gap: '14px' }}>
        <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', textTransform: 'uppercase', color: 'var(--color-secondary-400)' }}>Approval Required</span>
        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '24px' }}>Review sourced shortlist before pipeline insert</strong>
        <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>8 candidates are queued. Edit notes inline, approve the strongest profiles, or reject the batch.</p>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Button>Approve Selection</Button>
          <Button variant="ghost">Request Another Pass</Button>
        </div>
      </div>
    </Card>
  );
}
