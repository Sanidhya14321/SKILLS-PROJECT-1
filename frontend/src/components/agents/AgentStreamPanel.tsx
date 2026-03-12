import { Card } from '@/components/ui/Card';

const sampleEvents = [
  'Routing task to sourcing_agent',
  'Querying public web search tool',
  'Comparing results with internal candidate memory',
  'Waiting for human approval before insert',
];

export function AgentStreamPanel(): JSX.Element {
  return (
    <Card>
      <div style={{ display: 'grid', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <strong style={{ fontFamily: 'var(--font-display)' }}>Live Agent Stream</strong>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--color-primary-400)' }}>SSE connected</span>
        </div>
        {sampleEvents.map((event, index) => (
          <div key={event} style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: index === sampleEvents.length - 1 ? 'var(--color-text)' : 'var(--color-text-muted)' }}>
            [{String(index + 1).padStart(2, '0')}] {event}
          </div>
        ))}
      </div>
    </Card>
  );
}
