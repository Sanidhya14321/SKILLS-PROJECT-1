import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function SettingsPage(): JSX.Element {
  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <SectionHeading eyebrow="Settings" title="Workspace configuration" subtitle="Control team roles, billing, API keys, notifications, and integrations." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '16px' }}>
        {['Profile', 'Billing', 'Integrations'].map((panel) => (
          <Card key={panel}>
            <strong style={{ fontFamily: 'var(--font-display)' }}>{panel}</strong>
            <p style={{ color: 'var(--color-text-muted)' }}>Operational settings for {panel.toLowerCase()} live here.</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
