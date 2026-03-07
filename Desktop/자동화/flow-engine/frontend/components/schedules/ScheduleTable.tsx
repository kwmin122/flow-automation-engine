'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Schedule } from '@/lib/types';
import { useDeleteSchedule } from '@/hooks/useSchedules';
import { useToast } from '@/components/shared/ToastProvider';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

interface ScheduleTableProps {
  schedules: Schedule[];
  flowNames: Map<string, string>;
}

export function ScheduleTable({ schedules, flowNames }: ScheduleTableProps) {
  const router = useRouter();
  const { toast } = useToast();
  const deleteSchedule = useDeleteSchedule();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSchedule.mutateAsync(deleteTarget);
      toast('Schedule deleted');
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="bg-white rounded-card border border-border overflow-hidden">
        <div className="flex px-6 py-3 bg-[#F5F3F0]">
          <span className="w-[200px] font-body text-xs font-semibold text-secondary">ID</span>
          <span className="flex-1 font-body text-xs font-semibold text-secondary">Workflow</span>
          <span className="w-[160px] font-body text-xs font-semibold text-secondary">Cron</span>
          <span className="w-[80px] font-body text-xs font-semibold text-secondary">Status</span>
          <span className="w-[80px] font-body text-xs font-semibold text-secondary">Actions</span>
        </div>
        {schedules.map(s => (
          <div key={s.id} className="flex items-center px-6 py-3.5 border-b border-border/50">
            <span className="w-[200px] font-body text-xs text-muted font-mono truncate">{s.id.slice(0, 12)}...</span>
            <span className="flex-1 font-body text-sm text-sage cursor-pointer hover:underline"
              onClick={() => router.push(`/workflows/${s.flow_id}`)}>
              {flowNames.get(s.flow_id) || s.flow_id}
            </span>
            <span className="w-[160px] font-body text-xs font-mono text-secondary">{s.cron}</span>
            <span className="w-[80px]">
              <span className={`px-2 py-0.5 text-[10px] font-medium rounded-badge ${s.enabled ? 'bg-sage-light text-success-green' : 'bg-gray-100 text-gray-500'}`}>
                {s.enabled ? 'Active' : 'Paused'}
              </span>
            </span>
            <span className="w-[80px]">
              <button onClick={() => setDeleteTarget(s.id)}
                className="px-2 py-1 text-xs font-medium text-error-red bg-error-light rounded-input hover:opacity-80">
                Delete
              </button>
            </span>
          </div>
        ))}
      </div>
      <ConfirmDialog open={!!deleteTarget} title="Delete Schedule" message="Remove this schedule?"
        onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </>
  );
}
