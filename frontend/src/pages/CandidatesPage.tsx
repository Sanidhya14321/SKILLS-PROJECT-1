import { SectionHeading } from '@/components/ui/SectionHeading';
import { Table } from '@/components/ui/Table';

export function CandidatesPage(): JSX.Element {
  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <SectionHeading eyebrow="Candidates" title="Talent graph" subtitle="Search by skill, score, current company, or source channel." />
      <Table
        headers={['Name', 'Current Role', 'Skills', 'Match', 'Status']}
        rows={[
          ['Ava Cole', 'Senior Platform Engineer', 'Rust, Postgres, AWS', '91', 'Interview'],
          ['Jamal Reed', 'Backend Lead', 'Go, Kafka, GCP', '84', 'Screen'],
          ['Mina Park', 'ML Engineer', 'Python, LangChain, LLM Ops', '88', 'Shortlist'],
        ]}
      />
    </div>
  );
}
