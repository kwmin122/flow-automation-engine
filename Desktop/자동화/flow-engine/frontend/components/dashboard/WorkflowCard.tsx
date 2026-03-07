'use client';
import { useRouter } from 'next/navigation';
import { WorkflowDefinition } from '@/lib/types';

interface WorkflowCardProps {
  workflow: WorkflowDefinition;
}

export function WorkflowCard({ workflow }: WorkflowCardProps) {
  const router = useRouter();
  const badgeColor = workflow.trigger.type === 'schedule'
    ? 'bg-orange-light text-orange'
    : 'bg-sage-light text-success-green';

  return (
    <div
      onClick={() => router.push(`/workflows/${workflow.id}`)}
      className="bg-white rounded-card border border-border p-6 flex-1 cursor-pointer hover:shadow-md transition-shadow"
    >
      <span className={`${badgeColor} px-3 py-1 rounded-badge text-xs font-medium`}>
        {workflow.trigger.type === 'schedule' ? 'Scheduled' : 'Active'}
      </span>
      <h3 className="font-body text-[15px] font-semibold text-primary mt-3">{workflow.name}</h3>
      <p className="font-body text-sm text-secondary mt-1 line-clamp-2">
        {workflow.description || 'No description'}
      </p>
      <div className="flex gap-4 mt-3">
        <span className="font-body text-xs text-muted">{workflow.nodes.length} nodes</span>
      </div>
    </div>
  );
}
