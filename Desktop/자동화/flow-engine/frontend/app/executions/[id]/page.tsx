'use client';
import { useParams, useRouter } from 'next/navigation';
import { useExecution } from '@/hooks/useExecutions';
import { useExecuteFlow } from '@/hooks/useFlows';
import { useToast } from '@/components/shared/ToastProvider';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { NodeTimeline } from '@/components/executions/NodeTimeline';
import { JsonViewer } from '@/components/executions/JsonViewer';

export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const executeFlow = useExecuteFlow();

  const isRunning = (status?: string) => status === 'RUNNING' || status === 'QUEUED';
  const { data: execution, isLoading } = useExecution(id, undefined);

  // Poll if running
  const { data: polledExec } = useExecution(id, isRunning(execution?.status) ? 2000 : undefined);
  const exec = polledExec || execution;

  if (isLoading) return <div className="p-8 text-secondary">Loading...</div>;
  if (!exec) return <div className="p-8 text-error-red">Execution not found</div>;

  const handleRerun = async () => {
    try {
      const result = await executeFlow.mutateAsync({ id: exec.flow_id });
      toast(`Re-run started: ${result.execution_id}`);
      router.push(`/executions/${result.execution_id}`);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Re-run failed', 'error');
    }
  };

  return (
    <div className="px-20 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => router.push('/executions')} className="w-9 h-9 bg-white border border-border rounded-input flex items-center justify-center hover:bg-cream">
          &larr;
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="font-title text-2xl font-semibold text-primary">Execution</h1>
            <StatusBadge status={exec.status} />
          </div>
          <p className="text-xs text-muted font-mono mt-1">{exec.id}</p>
        </div>
        <button onClick={() => router.push(`/workflows/${exec.flow_id}`)}
          className="px-4 py-2 text-sm font-medium text-sage bg-sage-light rounded-badge hover:opacity-80">
          View Workflow
        </button>
        <button onClick={handleRerun}
          className="px-4 py-2 text-sm font-semibold text-white bg-sage rounded-badge hover:opacity-90">
          Re-run
        </button>
      </div>

      {exec.error && (
        <div className="bg-error-light border border-error-red/20 rounded-card p-4">
          <div className="text-sm font-semibold text-error-red">Error at node: {exec.error.node_id}</div>
          <div className="text-sm text-error-red mt-1">{exec.error.message}</div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 text-sm">
        <div className="bg-white rounded-card border border-border p-4">
          <div className="text-xs text-secondary mb-1">Flow ID</div>
          <div className="font-mono text-xs text-primary">{exec.flow_id}</div>
        </div>
        <div className="bg-white rounded-card border border-border p-4">
          <div className="text-xs text-secondary mb-1">Started</div>
          <div className="text-primary">{new Date(exec.started_at).toLocaleString()}</div>
        </div>
        <div className="bg-white rounded-card border border-border p-4">
          <div className="text-xs text-secondary mb-1">Completed</div>
          <div className="text-primary">{exec.completed_at ? new Date(exec.completed_at).toLocaleString() : '\u2014'}</div>
        </div>
      </div>

      <h2 className="font-title text-xl font-semibold text-primary">Node Timeline</h2>
      <NodeTimeline nodeStates={exec.node_states} nodeOutputs={exec.node_outputs} />

      <div className="space-y-3">
        <JsonViewer label="Trigger Data" data={exec.trigger_data} />
        <JsonViewer label="Variables" data={exec.variables} />
      </div>
    </div>
  );
}
