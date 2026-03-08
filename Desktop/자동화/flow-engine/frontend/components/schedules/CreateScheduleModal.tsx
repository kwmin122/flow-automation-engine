'use client';
import { useState, useEffect } from 'react';
import { WorkflowDefinition } from '@/lib/types';

interface CreateScheduleModalProps {
  open: boolean;
  workflows: WorkflowDefinition[];
  onCreate: (flowId: string, cron: string) => void;
  onCancel: () => void;
}

export function CreateScheduleModal({ open, workflows, onCreate, onCancel }: CreateScheduleModalProps) {
  const [flowId, setFlowId] = useState('');
  const [cron, setCron] = useState('');

  // C4: Reset state when modal reopens
  useEffect(() => {
    if (open) {
      setFlowId('');
      setCron('');
    }
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-card p-6 w-[440px] shadow-xl space-y-4">
        <h3 className="font-title text-lg font-semibold text-primary">New Schedule</h3>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-secondary">Workflow</span>
          <select value={flowId} onChange={e => setFlowId(e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none">
            <option value="">Select a workflow...</option>
            {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-secondary">Cron Expression</span>
          <input value={cron} onChange={e => setCron(e.target.value)}
            placeholder="0 9 * * *"
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none" />
          <span className="text-[10px] text-muted">e.g. &quot;0 9 * * *&quot; = every day at 9:00 AM</span>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onCancel} className="px-4 py-2 text-sm font-medium text-secondary rounded-input hover:bg-cream">Cancel</button>
          <button onClick={() => { if (flowId && cron) onCreate(flowId, cron); }}
            disabled={!flowId || !cron}
            className="px-5 py-2 text-sm font-semibold text-white bg-sage rounded-input hover:opacity-90 disabled:opacity-50">
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
