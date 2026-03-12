import { SectionHeading } from '@/components/ui/SectionHeading';
import { Table } from '@/components/ui/Table';

export function ClientsPage(): JSX.Element {
  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <SectionHeading eyebrow="Clients" title="Agency accounts" subtitle="Manage client access, billing rates, and associated searches." />
      <Table
        headers={['Client', 'Domain', 'Contact', 'Portal', 'Rate']}
        rows={[
          ['Northline', 'northline.dev', 'hiring@northline.dev', 'Enabled', '$32k'],
          ['Arcwell', 'arcwell.io', 'talent@arcwell.io', 'Enabled', '$45k'],
        ]}
      />
    </div>
  );
}
