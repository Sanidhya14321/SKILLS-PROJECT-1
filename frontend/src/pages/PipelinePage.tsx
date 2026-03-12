import { KanbanBoard } from '@/components/pipeline/KanbanBoard';
import { SectionHeading } from '@/components/ui/SectionHeading';

export function PipelinePage(): JSX.Element {
  return (
    <div style={{ display: 'grid', gap: '18px' }}>
      <SectionHeading eyebrow="Pipeline" title="Stage movement board" subtitle="Drag candidates across the hiring funnel and inspect detail in-context." />
      <KanbanBoard />
    </div>
  );
}
