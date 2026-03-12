import { Card } from '@/components/ui/Card';

const columns = [
  { name: 'Applied', cards: ['Ava Cole', 'Jamal Reed'] },
  { name: 'Screened', cards: ['Mina Park'] },
  { name: 'Interviewed', cards: ['Luca Stein', 'Priya Rao'] },
  { name: 'Offer', cards: ['Noah Bell'] },
];

export function KanbanBoard(): JSX.Element {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(220px, 1fr))', gap: '16px', overflowX: 'auto' }}>
      {columns.map((column) => (
        <Card key={column.name}>
          <div style={{ display: 'grid', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong style={{ fontFamily: 'var(--font-body)', textTransform: 'uppercase', fontSize: '12px' }}>{column.name}</strong>
              <span style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-body)', fontSize: '12px' }}>{column.cards.length}</span>
            </div>
            {column.cards.map((card) => (
              <div key={card} style={{ border: '1px solid var(--color-border)', padding: '14px', background: 'rgba(255,255,255,0.02)' }}>
                <div style={{ fontFamily: 'var(--font-display)' }}>{card}</div>
                <div style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-body)', fontSize: '12px', marginTop: '6px' }}>Score 84 • 3 days in stage</div>
              </div>
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
}
