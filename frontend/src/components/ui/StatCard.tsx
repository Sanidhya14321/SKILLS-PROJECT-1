import { Card } from '@/components/ui/Card';

interface StatCardProps {
  label: string;
  value: string;
  change: string;
}

export function StatCard({ label, value, change }: StatCardProps): JSX.Element {
  return (
    <Card>
      <div style={{ display: 'grid', gap: '12px' }}>
        <span style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-body)', textTransform: 'uppercase', fontSize: '12px' }}>{label}</span>
        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '34px', letterSpacing: '-0.05em' }}>{value}</strong>
        <span style={{ color: 'var(--color-primary-400)', fontFamily: 'var(--font-body)', fontSize: '12px' }}>{change}</span>
      </div>
    </Card>
  );
}
