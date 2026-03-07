'use client';
import { useRouter } from 'next/navigation';
import { Execution } from '@/lib/types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ExecutionTableProps {
  executions: Execution[];
  flowNames: Map<string, string>;
}

export function ExecutionTable({ executions, flowNames }: ExecutionTableProps) {
  const router = useRouter();

  return (
    <div className="bg-white rounded-card border border-border overflow-hidden">
      <div className="flex px-6 py-3 bg-[#F5F3F0]">
        <span className="w-[200px] font-body text-xs font-semibold text-secondary">ID</span>
        <span className="flex-1 font-body text-xs font-semibold text-secondary">Workflow</span>
        <span className="w-[120px] font-body text-xs font-semibold text-secondary">Status</span>
        <span className="w-[100px] font-body text-xs font-semibold text-secondary">Duration</span>
        <span className="w-[140px] font-body text-xs font-semibold text-secondary">Started</span>
      </div>
      {executions.map(e => {
        const dur = e.completed_at
          ? ((new Date(e.completed_at).getTime() - new Date(e.started_at).getTime()) / 1000).toFixed(1) + 's'
          : '\u2014';
        return (
          <div key={e.id} onClick={() => router.push(`/executions/${e.id}`)}
            className="flex items-center px-6 py-3.5 border-b border-border/50 hover:bg-cream/50 cursor-pointer">
            <span className="w-[200px] font-body text-xs text-muted font-mono truncate">{e.id.slice(0, 12)}...</span>
            <span className="flex-1 font-body text-sm text-primary">{flowNames.get(e.flow_id) || e.flow_id}</span>
            <span className="w-[120px]"><StatusBadge status={e.status} /></span>
            <span className="w-[100px] font-body text-sm text-secondary">{dur}</span>
            <span className="w-[140px] font-body text-sm text-muted">{new Date(e.started_at).toLocaleTimeString()}</span>
          </div>
        );
      })}
    </div>
  );
}
