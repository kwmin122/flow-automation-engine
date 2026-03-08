'use client';
import { useMemo } from 'react';
import Link from 'next/link';
import { useFlows } from '@/hooks/useFlows';
import { useExecutions } from '@/hooks/useExecutions';
import { useSchedules } from '@/hooks/useSchedules';
import { useI18n } from '@/lib/i18n';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { WorkflowCard } from '@/components/dashboard/WorkflowCard';
import { ExecutionRow } from '@/components/dashboard/ExecutionRow';
import { QuickStartGuide } from '@/components/dashboard/QuickStartGuide';

export default function DashboardPage() {
  const { t } = useI18n();
  const { data: flowsData } = useFlows();
  const { data: execData } = useExecutions();
  const { data: schedData } = useSchedules();

  const flows = useMemo(() => flowsData?.data || [], [flowsData?.data]);
  const schedules = schedData?.data || [];
  const executions = execData?.data || [];
  const running = executions.filter(e => e.status === 'RUNNING').length;
  const completed = executions.filter(e => e.status === 'COMPLETED').length;
  const total = executions.length;
  const successRate = total > 0 ? ((completed / total) * 100).toFixed(1) : '0';

  const flowMap = useMemo(() => new Map(flows.map(f => [f.id, f.name])), [flows]);

  return (
    <div className="px-20 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-title text-3xl font-semibold text-primary">{t('dash.title')}</h1>
          <p className="font-body text-sm text-secondary mt-1">{t('dash.subtitle')}</p>
        </div>
        <Link href="/workflows/new" className="px-5 py-2.5 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">
          {t('dash.newWorkflow')}
        </Link>
      </div>

      {/* Metrics */}
      <div className="flex gap-5">
        <MetricCard icon="📊" iconColor="bg-sage" value={flows.length} label={t('dash.totalWorkflows')} href="/workflows" />
        <MetricCard icon="⚡" iconColor="bg-orange" value={running} label={t('dash.activeExec')} trend={`${running}${t('dash.runningNow')}`} trendColor="text-orange" href="/executions?status=RUNNING" />
        <MetricCard icon="✓" iconColor="bg-success-green" value={`${successRate}%`} label={t('dash.successRate')} href="/executions" />
        <MetricCard icon="⏰" iconColor="bg-purple" value={schedules.length} label={t('dash.schedules')} href="/schedules" />
      </div>

      {/* Recent Workflows */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-title text-xl font-semibold text-primary">{t('dash.recentWorkflows')}</h2>
          <Link href="/workflows" className="font-body text-sm text-sage">{t('dash.viewAll')}</Link>
        </div>
        <div className="flex gap-5">
          {flows.slice(0, 3).map(f => <WorkflowCard key={f.id} workflow={f} />)}
          {flows.length === 0 && <p className="text-secondary text-sm">{t('dash.noWorkflows')}</p>}
        </div>
      </div>

      {/* Recent Executions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-title text-xl font-semibold text-primary">{t('dash.recentExec')}</h2>
          <Link href="/executions" className="font-body text-sm text-sage">{t('dash.viewAll')}</Link>
        </div>
        <div className="bg-white rounded-card border border-border overflow-hidden">
          <div className="flex px-6 py-3 bg-[#F5F3F0]">
            <span className="flex-1 font-body text-xs font-semibold text-secondary">{t('table.workflow')}</span>
            <span className="w-[100px] font-body text-xs font-semibold text-secondary">{t('table.status')}</span>
            <span className="w-[100px] font-body text-xs font-semibold text-secondary">{t('table.duration')}</span>
            <span className="w-[140px] font-body text-xs font-semibold text-secondary">{t('table.time')}</span>
          </div>
          {executions.slice(0, 5).map(e => (
            <ExecutionRow key={e.id} execution={e} workflowName={flowMap.get(e.flow_id)} />
          ))}
          {executions.length === 0 && (
            <div className="px-6 py-8 text-center text-secondary text-sm">{t('dash.noExec')}</div>
          )}
        </div>
      </div>

      {/* Quick Start Guide */}
      <QuickStartGuide />
    </div>
  );
}
