'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useExecutions } from '@/hooks/useExecutions';
import { useFlows } from '@/hooks/useFlows';
import { ExecutionTable } from '@/components/executions/ExecutionTable';
import { EmptyState } from '@/components/shared/EmptyState';

const STATUS_TABS = ['All', 'RUNNING', 'COMPLETED', 'FAILED'] as const;

function ExecutionsContent() {
  const searchParams = useSearchParams();
  const initStatus = searchParams.get('status') || 'All';
  const [statusFilter, setStatusFilter] = useState(initStatus);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const { data: execData } = useExecutions(undefined, autoRefresh ? 3000 : undefined);
  const { data: flowsData } = useFlows();

  const executions = execData?.data || [];
  const filtered = statusFilter === 'All' ? executions : executions.filter(e => e.status === statusFilter);
  const flowNames = new Map((flowsData?.data || []).map(f => [f.id, f.name]));

  return (
    <div className="px-20 py-8 space-y-6">
      <h1 className="font-title text-3xl font-semibold text-primary">Executions</h1>

      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {STATUS_TABS.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-input ${
                statusFilter === s ? 'bg-sage text-white' : 'bg-white text-secondary border border-border hover:bg-cream'
              }`}>
              {s}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-secondary cursor-pointer">
          <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
          Auto-refresh (3s)
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState message="No executions found" />
      ) : (
        <ExecutionTable executions={filtered} flowNames={flowNames} />
      )}
    </div>
  );
}

export default function ExecutionsPage() {
  return (
    <Suspense fallback={<div className="px-20 py-8"><h1 className="font-title text-3xl font-semibold text-primary">Executions</h1></div>}>
      <ExecutionsContent />
    </Suspense>
  );
}
