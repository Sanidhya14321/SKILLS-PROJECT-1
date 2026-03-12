import { Card } from '@/components/ui/Card';

export function ClientPortalPage(): JSX.Element {
  return (
    <main style={{ padding: '48px', minHeight: '100vh' }}>
      <Card>
        <div style={{ display: 'grid', gap: '12px', maxWidth: '680px' }}>
          <span style={{ fontFamily: 'var(--font-body)', textTransform: 'uppercase', color: 'var(--color-primary-400)', fontSize: '12px' }}>Client Viewer Portal</span>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '38px' }}>Review shortlisted candidates without leaving the loop</h1>
          <p style={{ margin: 0, color: 'var(--color-text-muted)' }}>Open your secure magic link to comment, mark interest, and track role progress in real time.</p>
        </div>
      </Card>
    </main>
  );
}
