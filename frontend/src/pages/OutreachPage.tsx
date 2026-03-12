import { SectionHeading } from '@/components/ui/SectionHeading';
import { Table } from '@/components/ui/Table';

export function OutreachPage(): JSX.Element {
  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <SectionHeading eyebrow="Outreach" title="Sequenced recruiter messaging" subtitle="Approve, edit, and track 3-touch campaigns with response analytics." />
      <Table
        headers={['Candidate', 'Sequence', 'Open Rate', 'Reply Rate', 'Status']}
        rows={[
          ['Ava Cole', 'Founding BE intro', '62%', '18%', 'Scheduled'],
          ['Luca Stein', 'VP Product outreach', '51%', '11%', 'Awaiting approval'],
        ]}
      />
    </div>
  );
}
