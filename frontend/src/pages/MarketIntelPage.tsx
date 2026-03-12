import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function MarketIntelPage(): JSX.Element {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 0.9fr', gap: '18px' }}>
      <div>
        <SectionHeading eyebrow="Market Intel" title="Salary and trend intelligence" subtitle="Chat over uploaded market reports with source-aware answers." />
        <Card>
          <div style={{ display: 'grid', gap: '12px' }}>
            <div style={{ fontFamily: 'var(--font-body)', color: 'var(--color-text-muted)', fontSize: '12px' }}>Recruiter</div>
            <div style={{ border: '1px solid var(--color-border)', padding: '14px' }}>What is the P75 base salary for a Staff Engineer in Berlin?</div>
            <div style={{ fontFamily: 'var(--font-body)', color: 'var(--color-primary-400)', fontSize: '12px' }}>NeuralHire cites 3 sources</div>
            <div style={{ border: '1px solid rgba(15,255,193,0.24)', padding: '14px', background: 'rgba(15,255,193,0.06)' }}>
              P75 base salary is trending between €118k and €136k, with strongest upward pressure in AI infrastructure and infra-platform roles.
            </div>
          </div>
        </Card>
      </div>
      <Card>
        <strong style={{ fontFamily: 'var(--font-display)', display: 'block', marginBottom: '16px' }}>Reports</strong>
        <div style={{ display: 'grid', gap: '12px' }}>
          {['Mercer 2026 EMEA Survey.pdf', 'Ravio Berlin SWE Benchmarks.pdf', 'Competitor Job Posting Snapshot'].map((item) => (
            <div key={item} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', border: '1px solid var(--color-border)' }}>
              <span>{item}</span>
              <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'var(--color-primary-400)' }}>Ready</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
