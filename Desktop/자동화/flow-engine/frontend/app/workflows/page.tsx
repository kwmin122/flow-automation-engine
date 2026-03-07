'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useFlows } from '@/hooks/useFlows';
import { WorkflowTable } from '@/components/workflows/WorkflowTable';
import { EmptyState } from '@/components/shared/EmptyState';

const FILTERS = ['all', 'webhook', 'schedule', 'manual'] as const;

function WorkflowsContent() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [triggerFilter, setTriggerFilter] = useState<string>('all');
  const { data, isLoading } = useFlows();
  const workflows = data?.data || [];

  return (
    <div className="px-20 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-title text-3xl font-semibold text-primary">Workflows</h1>
        <Link href="/workflows/new" className="px-5 py-2.5 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">
          + New Workflow
        </Link>
      </div>

      <div className="flex gap-4 items-center">
        <input
          type="text"
          placeholder="Search by name..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-64 px-3 py-2 text-sm font-body bg-white border border-border rounded-input outline-none focus:border-sage"
        />
        <div className="flex gap-1">
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setTriggerFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-input capitalize ${
                triggerFilter === f ? 'bg-sage text-white' : 'bg-white text-secondary border border-border hover:bg-cream'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-secondary text-sm">Loading...</div>
      ) : workflows.length === 0 ? (
        <EmptyState message="No workflows yet" actionLabel="Create your first workflow" actionHref="/workflows/new" />
      ) : (
        <WorkflowTable workflows={workflows} search={search} triggerFilter={triggerFilter} />
      )}
    </div>
  );
}

export default function WorkflowsPage() {
  return (
    <Suspense fallback={<div className="px-20 py-8 text-secondary text-sm">Loading...</div>}>
      <WorkflowsContent />
    </Suspense>
  );
}
