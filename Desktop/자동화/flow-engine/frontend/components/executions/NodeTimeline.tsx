'use client';
import { useState } from 'react';
import { NodeState } from '@/lib/types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface NodeTimelineProps {
  nodeStates: Record<string, NodeState>;
  nodeOutputs: Record<string, unknown>;
}

export function NodeTimeline({ nodeStates, nodeOutputs }: NodeTimelineProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  const entries = Object.values(nodeStates).sort((a, b) =>
    (a.started_at || '').localeCompare(b.started_at || '')
  );

  return (
    <div className="space-y-2">
      {entries.map(ns => {
        const isOpen = expanded === ns.node_id;
        const duration = ns.started_at && ns.completed_at
          ? ((new Date(ns.completed_at).getTime() - new Date(ns.started_at).getTime()) / 1000).toFixed(2) + 's'
          : '\u2014';

        return (
          <div key={ns.node_id} className="border border-border rounded-input overflow-hidden">
            <button onClick={() => setExpanded(isOpen ? null : ns.node_id)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-cream/50">
              <div className={`w-2 h-2 rounded-full ${
                ns.status === 'COMPLETED' ? 'bg-success-green' :
                ns.status === 'FAILED' ? 'bg-error-red' :
                ns.status === 'RUNNING' ? 'bg-orange animate-pulse' : 'bg-muted'
              }`} />
              <span className="flex-1 text-left text-sm font-medium text-primary">{ns.node_id}</span>
              <StatusBadge status={ns.status} />
              <span className="text-xs text-muted w-16 text-right">{duration}</span>
              <span className="text-muted">{isOpen ? '\u25BE' : '\u25B8'}</span>
            </button>
            {isOpen && (
              <div className="px-4 py-3 bg-white border-t border-border space-y-2">
                {ns.retry_count > 0 && (
                  <div className="text-xs text-orange">Retries: {ns.retry_count}</div>
                )}
                {ns.error && (
                  <div className="text-xs text-error-red bg-error-light p-2 rounded">{ns.error}</div>
                )}
                {ns.node_id in nodeOutputs && (
                  <pre className="text-xs font-mono text-secondary bg-cream p-2 rounded overflow-x-auto max-h-40">
                    {JSON.stringify(nodeOutputs[ns.node_id], null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
