'use client';
import { useState } from 'react';
import { useSchedules, useCreateSchedule } from '@/hooks/useSchedules';
import { useFlows } from '@/hooks/useFlows';
import { useToast } from '@/components/shared/ToastProvider';
import { ScheduleTable } from '@/components/schedules/ScheduleTable';
import { CreateScheduleModal } from '@/components/schedules/CreateScheduleModal';
import { EmptyState } from '@/components/shared/EmptyState';

export default function SchedulesPage() {
  const { toast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const { data: schedData } = useSchedules();
  const { data: flowsData } = useFlows();
  const createSchedule = useCreateSchedule();

  const schedules = schedData?.data || [];
  const workflows = flowsData?.data || [];
  const flowNames = new Map(workflows.map(f => [f.id, f.name]));

  const handleCreate = async (flowId: string, cron: string) => {
    try {
      await createSchedule.mutateAsync({ flow_id: flowId, cron });
      toast('Schedule created');
      setShowModal(false);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : 'Create failed', 'error');
    }
  };

  return (
    <div className="px-20 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-title text-3xl font-semibold text-primary">Schedules</h1>
        <button onClick={() => setShowModal(true)}
          className="px-5 py-2.5 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">
          + New Schedule
        </button>
      </div>

      {schedules.length === 0 ? (
        <EmptyState message="No schedules yet" />
      ) : (
        <ScheduleTable schedules={schedules} flowNames={flowNames} />
      )}

      <CreateScheduleModal open={showModal} workflows={workflows} onCreate={handleCreate} onCancel={() => setShowModal(false)} />
    </div>
  );
}
