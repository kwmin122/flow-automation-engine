'use client';
import { useRouter } from 'next/navigation';
import { Execution } from '@/lib/types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ExecutionRowProps {
  execution: Execution;
  workflowName?: string;
}

export function ExecutionRow({ execution, workflowName }: ExecutionRowProps) {
  const router = useRouter();
  const duration = execution.completed_at
    ? ((new Date(execution.completed_at).getTime() - new Date(execution.started_at).getTime()) / 1000).toFixed(1) + 's'
    : '\u2014';
  const timeAgo = getTimeAgo(execution.started_at);

  return (
    <div
      onClick={() => router.push(`/executions/${execution.id}`)}
      className="flex items-center px-6 py-3.5 border-b border-border/50 hover:bg-cream/50 cursor-pointer"
    >
      <span className="flex-1 font-body text-sm text-primary">{workflowName || execution.flow_id}</span>
      <span className="w-[100px]"><StatusBadge status={execution.status} /></span>
      <span className="w-[100px] font-body text-sm text-secondary">{duration}</span>
      <span className="w-[140px] font-body text-sm text-muted">{timeAgo}</span>
    </div>
  );
}

function getTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
