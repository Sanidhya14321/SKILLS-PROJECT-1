import { SectionHeading } from '@/components/ui/SectionHeading';
import { Table } from '@/components/ui/Table';
import { useJobs } from '@/hooks/useEntities';

export function JobsPage(): JSX.Element {
  const { data, isLoading, isError } = useJobs();

  if (isLoading) {
    return (
      <div style={{ display: 'grid', gap: '18px' }}>
        <SectionHeading eyebrow="Jobs" title="Open searches" subtitle="Loading jobs..." />
      </div>
    );
  }

  if (isError) {
    return (
      <div style={{ display: 'grid', gap: '18px' }}>
        <SectionHeading eyebrow="Jobs" title="Open searches" subtitle="Could not load jobs. Check login/API status." />
      </div>
    );
  }

  const rows = (data?.data ?? []).map((job) => [
    String(job.title ?? 'Untitled role'),
    String(job.client_name ?? '-'),
    String(job.location ?? '-'),
    String(job.recruiter_name ?? '-'),
    String(job.status ?? 'Open'),
  ]);

  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <SectionHeading eyebrow="Jobs" title="Open searches" subtitle="Filter by recruiter, client, seniority, and live pipeline health." />
      <Table
        headers={['Role', 'Client', 'Location', 'Recruiter', 'Status']}
        rows={rows}
      />
    </div>
  );
}
