'use client';
import Link from 'next/link';
import { useFlows } from '@/hooks/useFlows';
import { useExecutions } from '@/hooks/useExecutions';
import { useSchedules } from '@/hooks/useSchedules';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { WorkflowCard } from '@/components/dashboard/WorkflowCard';
import { ExecutionRow } from '@/components/dashboard/ExecutionRow';

export default function DashboardPage() {
  const { data: flowsData } = useFlows();
  const { data: execData } = useExecutions();
  const { data: schedData } = useSchedules();

  const flows = flowsData?.data || [];
  const schedules = schedData?.data || [];
  const executions = execData?.data || [];
  const running = executions.filter(e => e.status === 'RUNNING').length;
  const completed = executions.filter(e => e.status === 'COMPLETED').length;
  const total = executions.length;
  const successRate = total > 0 ? ((completed / total) * 100).toFixed(1) : '0';

  const flowMap = new Map(flows.map(f => [f.id, f.name]));

  return (
    <div className="px-20 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-title text-3xl font-semibold text-primary">Dashboard</h1>
          <p className="font-body text-sm text-secondary mt-1">Monitor your workflows and executions</p>
        </div>
        <Link href="/workflows/new" className="px-5 py-2.5 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">
          + New Workflow
        </Link>
      </div>

      {/* Metrics */}
      <div className="flex gap-5">
        <MetricCard icon="📊" iconColor="bg-sage" value={flows.length} label="Total Workflows" href="/workflows" />
        <MetricCard icon="⚡" iconColor="bg-orange" value={running} label="Active Executions" trend={`${running} running now`} trendColor="text-orange" href="/executions?status=RUNNING" />
        <MetricCard icon="✓" iconColor="bg-success-green" value={`${successRate}%`} label="Success Rate" href="/executions" />
        <MetricCard icon="⏰" iconColor="bg-purple" value={schedules.length} label="Schedules" href="/schedules" />
      </div>

      {/* Recent Workflows */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-title text-xl font-semibold text-primary">Recent Workflows</h2>
          <Link href="/workflows" className="font-body text-sm text-sage">View all →</Link>
        </div>
        <div className="flex gap-5">
          {flows.slice(0, 3).map(f => <WorkflowCard key={f.id} workflow={f} />)}
          {flows.length === 0 && <p className="text-secondary text-sm">No workflows yet</p>}
        </div>
      </div>

      {/* Recent Executions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-title text-xl font-semibold text-primary">Recent Executions</h2>
          <Link href="/executions" className="font-body text-sm text-sage">View all →</Link>
        </div>
        <div className="bg-white rounded-card border border-border overflow-hidden">
          <div className="flex px-6 py-3 bg-[#F5F3F0]">
            <span className="flex-1 font-body text-xs font-semibold text-secondary">Workflow</span>
            <span className="w-[100px] font-body text-xs font-semibold text-secondary">Status</span>
            <span className="w-[100px] font-body text-xs font-semibold text-secondary">Duration</span>
            <span className="w-[140px] font-body text-xs font-semibold text-secondary">Time</span>
          </div>
          {executions.slice(0, 5).map(e => (
            <ExecutionRow key={e.id} execution={e} workflowName={flowMap.get(e.flow_id)} />
          ))}
          {executions.length === 0 && (
            <div className="px-6 py-8 text-center text-secondary text-sm">No executions yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
