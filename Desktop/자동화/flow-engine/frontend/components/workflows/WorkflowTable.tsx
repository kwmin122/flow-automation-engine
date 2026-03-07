'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WorkflowDefinition } from '@/lib/types';
import { useDeleteFlow, useExecuteFlow } from '@/hooks/useFlows';
import { useToast } from '@/components/shared/ToastProvider';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

interface WorkflowTableProps {
  workflows: WorkflowDefinition[];
  search: string;
  triggerFilter: string;
}

export function WorkflowTable({ workflows, search, triggerFilter }: WorkflowTableProps) {
  const router = useRouter();
  const { toast } = useToast();
  const deleteFlow = useDeleteFlow();
  const executeFlow = useExecuteFlow();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const filtered = workflows.filter(w => {
    const matchName = w.name.toLowerCase().includes(search.toLowerCase());
    const matchTrigger = triggerFilter === 'all' || w.trigger.type === triggerFilter;
    return matchName && matchTrigger;
  });

  const handleRun = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      const result = await executeFlow.mutateAsync({ id });
      toast(`Execution started: ${result.execution_id}`);
      router.push(`/executions/${result.execution_id}`);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Run failed', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteFlow.mutateAsync(deleteTarget);
      toast('Workflow deleted');
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="bg-white rounded-card border border-border overflow-hidden">
        <div className="flex px-6 py-3 bg-[#F5F3F0]">
          <span className="flex-1 font-body text-xs font-semibold text-secondary">Name</span>
          <span className="w-[120px] font-body text-xs font-semibold text-secondary">Trigger</span>
          <span className="w-[80px] font-body text-xs font-semibold text-secondary">Nodes</span>
          <span className="w-[100px] font-body text-xs font-semibold text-secondary">Actions</span>
        </div>
        {filtered.map(w => (
          <div
            key={w.id}
            onClick={() => router.push(`/workflows/${w.id}`)}
            className="flex items-center px-6 py-3.5 border-b border-border/50 hover:bg-cream/50 cursor-pointer"
          >
            <span className="flex-1 font-body text-sm text-primary font-medium">{w.name}</span>
            <span className="w-[120px] font-body text-xs text-secondary capitalize">{w.trigger.type}</span>
            <span className="w-[80px] font-body text-sm text-secondary">{w.nodes.length}</span>
            <span className="w-[100px] flex gap-2">
              <button
                onClick={(e) => handleRun(e, w.id)}
                className="px-2 py-1 text-xs font-medium text-sage bg-sage-light rounded-input hover:opacity-80"
              >
                Run
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setDeleteTarget(w.id); }}
                className="px-2 py-1 text-xs font-medium text-error-red bg-error-light rounded-input hover:opacity-80"
              >
                Del
              </button>
            </span>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="px-6 py-8 text-center text-secondary text-sm">No workflows found</div>
        )}
      </div>
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Workflow"
        message="This action cannot be undone. Are you sure?"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
