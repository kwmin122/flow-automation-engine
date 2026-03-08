'use client';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { WorkflowDefinition } from '@/lib/types';

interface TemplatesModalProps {
  onSelect: (workflow: WorkflowDefinition) => void;
  onClose: () => void;
}

interface Template {
  id: string;
  nameKo: string;
  nameEn: string;
  descKo: string;
  descEn: string;
  category: string;
  icon: string;
  workflow: WorkflowDefinition;
}

const TEMPLATES: Template[] = [
  {
    id: 'tpl_api_notify',
    nameKo: 'API 호출 → 슬랙 알림',
    nameEn: 'API Call → Slack Notification',
    descKo: 'REST API에서 데이터를 가져와서 슬랙 채널로 결과를 전송합니다.',
    descEn: 'Fetch data from a REST API and send results to a Slack channel.',
    category: 'integration',
    icon: '🔗',
    workflow: {
      id: '', name: 'API to Slack', version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'n1', type: 'task', name: 'Fetch Data', task_type: 'api_call', config: { url: 'https://api.example.com/data', method: 'GET', __position: { x: 250, y: 100 } } },
        { id: 'n2', type: 'task', name: 'Send to Slack', task_type: 'notify', config: { channel: 'slack', message: 'Result: {{result}}', __position: { x: 250, y: 230 } }, next: null },
      ],
    },
  },
  {
    id: 'tpl_schedule_report',
    nameKo: '매일 아침 리포트 생성',
    nameEn: 'Daily Morning Report',
    descKo: '매일 9시에 API를 호출하고, LLM으로 요약한 후, 이메일로 전송합니다.',
    descEn: 'Every day at 9am, call API, summarize with LLM, send via email.',
    category: 'report',
    icon: '📊',
    workflow: {
      id: '', name: 'Daily Report', version: 1,
      trigger: { type: 'schedule', config: { cron: '0 9 * * *' } },
      nodes: [
        { id: 'n1', type: 'task', name: 'Fetch Report Data', task_type: 'api_call', config: { url: 'https://api.example.com/report', method: 'GET', __position: { x: 250, y: 100 } }, next: 'n2' },
        { id: 'n2', type: 'task', name: 'AI Summary', task_type: 'llm', config: { provider: 'openai', model: 'gpt-4o-mini', prompt: 'Summarize: {{input}}', __position: { x: 250, y: 230 } }, next: 'n3' },
        { id: 'n3', type: 'task', name: 'Email Report', task_type: 'notify', config: { channel: 'email', email_to: 'team@company.com', email_subject: 'Daily Report', message: '{{result}}', __position: { x: 250, y: 360 } } },
      ],
    },
  },
  {
    id: 'tpl_webhook_db',
    nameKo: '웹훅 수신 → DB 저장',
    nameEn: 'Webhook → Save to DB',
    descKo: '외부 웹훅으로 데이터를 수신하여 데이터베이스에 저장합니다.',
    descEn: 'Receive data via webhook and save it to the database.',
    category: 'data',
    icon: '💾',
    workflow: {
      id: '', name: 'Webhook to DB', version: 1,
      trigger: { type: 'webhook', config: { path: '/incoming' } },
      nodes: [
        { id: 'n1', type: 'task', name: 'Transform Data', task_type: 'transform', config: { expression: '$.body', __position: { x: 250, y: 100 } }, next: 'n2' },
        { id: 'n2', type: 'task', name: 'Save to DB', task_type: 'db_operation', config: { operation: 'insert', table: 'events', __position: { x: 250, y: 230 } }, next: 'n3' },
        { id: 'n3', type: 'task', name: 'Confirm', task_type: 'notify', config: { channel: 'console', message: 'Saved: {{result.id}}', __position: { x: 250, y: 360 } } },
      ],
    },
  },
  {
    id: 'tpl_approval',
    nameKo: '조건 분기 승인 워크플로우',
    nameEn: 'Conditional Approval Flow',
    descKo: '데이터를 검증하고, 조건에 따라 승인/거절 경로로 분기합니다.',
    descEn: 'Validate data and route to approve/reject based on conditions.',
    category: 'process',
    icon: '✅',
    workflow: {
      id: '', name: 'Approval Flow', version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'n1', type: 'task', name: 'Get Request', task_type: 'api_call', config: { url: 'https://api.example.com/request', method: 'GET', __position: { x: 250, y: 100 } }, next: 'n2' },
        { id: 'n2', type: 'control', name: 'Check Amount', control_type: 'decision', config: { condition: 'amount <= 10000', on_true: 'n3', on_false: 'n4', __position: { x: 250, y: 230 } } },
        { id: 'n3', type: 'task', name: 'Auto Approve', task_type: 'notify', config: { channel: 'slack', message: 'Approved: {{result}}', __position: { x: 100, y: 380 } } },
        { id: 'n4', type: 'task', name: 'Manager Review', task_type: 'notify', config: { channel: 'email', email_to: 'manager@company.com', message: 'Review needed: {{result}}', __position: { x: 400, y: 380 } } },
      ],
    },
  },
  {
    id: 'tpl_ai_pipeline',
    nameKo: 'AI 데이터 분석 파이프라인',
    nameEn: 'AI Data Analysis Pipeline',
    descKo: 'API에서 데이터를 수집하고, AI로 분석한 후, 리포트를 생성하여 알림을 보냅니다.',
    descEn: 'Collect data from API, analyze with AI, generate report, and notify.',
    category: 'ai',
    icon: '🤖',
    workflow: {
      id: '', name: 'AI Pipeline', version: 1,
      trigger: { type: 'schedule', config: { cron: '0 */6 * * *' } },
      nodes: [
        { id: 'n1', type: 'task', name: 'Collect Data', task_type: 'api_call', config: { url: 'https://api.example.com/metrics', method: 'GET', __position: { x: 250, y: 100 } }, next: 'n2' },
        { id: 'n2', type: 'task', name: 'AI Analysis', task_type: 'llm', config: { provider: 'openai', model: 'gpt-4o', system_prompt: 'You are a data analyst.', prompt: 'Analyze: {{input}}', temperature: 0.3, __position: { x: 250, y: 230 } }, next: 'n3' },
        { id: 'n3', type: 'task', name: 'Generate Report', task_type: 'file_generate', config: { format: 'pdf', template: 'analysis_report', __position: { x: 250, y: 360 } }, next: 'n4' },
        { id: 'n4', type: 'task', name: 'Notify Team', task_type: 'notify', config: { channel: 'slack', message: 'New report: {{result.url}}', __position: { x: 250, y: 490 } } },
      ],
    },
  },
  {
    id: 'tpl_etl',
    nameKo: 'ETL 데이터 파이프라인',
    nameEn: 'ETL Data Pipeline',
    descKo: '데이터를 추출(Extract), 변환(Transform), 적재(Load)하는 ETL 파이프라인입니다.',
    descEn: 'Extract, Transform, and Load data pipeline.',
    category: 'data',
    icon: '🔄',
    workflow: {
      id: '', name: 'ETL Pipeline', version: 1,
      trigger: { type: 'schedule', config: { cron: '0 2 * * *' } },
      nodes: [
        { id: 'n1', type: 'task', name: 'Extract', task_type: 'api_call', config: { url: 'https://source.example.com/export', method: 'GET', __position: { x: 250, y: 100 } }, next: 'n2' },
        { id: 'n2', type: 'task', name: 'Transform', task_type: 'code_execute', config: { language: 'javascript', code: '// Clean and transform\nreturn input.data.map(r => ({\n  id: r.id,\n  value: r.amount * 1.1,\n  date: new Date(r.ts).toISOString()\n}));', __position: { x: 250, y: 230 } }, next: 'n3' },
        { id: 'n3', type: 'task', name: 'Load', task_type: 'db_operation', config: { operation: 'upsert', table: 'analytics', __position: { x: 250, y: 360 } }, next: 'n4' },
        { id: 'n4', type: 'task', name: 'Log', task_type: 'notify', config: { channel: 'console', message: 'ETL complete: {{result.count}} rows', __position: { x: 250, y: 490 } } },
      ],
    },
  },
];

const CATEGORIES = [
  { id: 'all', ko: '전체', en: 'All' },
  { id: 'integration', ko: '연동', en: 'Integration' },
  { id: 'report', ko: '리포트', en: 'Report' },
  { id: 'data', ko: '데이터', en: 'Data' },
  { id: 'process', ko: '프로세스', en: 'Process' },
  { id: 'ai', ko: 'AI', en: 'AI' },
];

export function TemplatesModal({ onSelect, onClose }: TemplatesModalProps) {
  const { lang } = useI18n();
  const isKo = lang === 'ko';
  const [cat, setCat] = useState('all');

  const filtered = cat === 'all' ? TEMPLATES : TEMPLATES.filter(t => t.category === cat);

  const handleSelect = (tpl: Template) => {
    const wf = {
      ...tpl.workflow,
      id: `wf_${crypto.randomUUID().slice(0, 12)}`,
      name: isKo ? tpl.nameKo : tpl.nameEn,
    };
    // Wire up next pointers
    for (let i = 0; i < wf.nodes.length - 1; i++) {
      if (wf.nodes[i].next === undefined) wf.nodes[i].next = wf.nodes[i + 1].id;
    }
    onSelect(wf);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-card shadow-2xl w-[780px] max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 bg-orange/10 rounded-full flex items-center justify-center text-orange text-sm">&#9733;</span>
            <h2 className="font-title text-lg font-semibold text-primary">
              {isKo ? '템플릿으로 시작하기' : 'Start from Template'}
            </h2>
          </div>
          <button onClick={onClose} className="text-muted hover:text-primary text-lg">&#10005;</button>
        </div>

        {/* Category filter */}
        <div className="px-6 py-3 flex gap-2 border-b border-border/50">
          {CATEGORIES.map(c => (
            <button
              key={c.id}
              onClick={() => setCat(c.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-badge transition-colors ${
                cat === c.id ? 'bg-sage text-white' : 'bg-cream text-secondary hover:bg-border'
              }`}
            >
              {isKo ? c.ko : c.en}
            </button>
          ))}
        </div>

        {/* Templates grid */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            {filtered.map(tpl => (
              <button
                key={tpl.id}
                onClick={() => handleSelect(tpl)}
                className="text-left p-4 bg-cream rounded-card border border-border/50 hover:border-sage hover:shadow-sm transition-all group"
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-xl">{tpl.icon}</span>
                  <span className="font-body text-sm font-semibold text-primary group-hover:text-sage">
                    {isKo ? tpl.nameKo : tpl.nameEn}
                  </span>
                </div>
                <p className="text-xs text-secondary leading-relaxed">
                  {isKo ? tpl.descKo : tpl.descEn}
                </p>
                <div className="flex gap-1.5 mt-3">
                  {tpl.workflow.nodes.map(n => (
                    <span key={n.id} className={`px-1.5 py-0.5 text-[9px] font-medium rounded ${
                      n.type === 'control' ? 'bg-purple/10 text-purple' : 'bg-orange/10 text-orange'
                    }`}>
                      {n.task_type || n.control_type}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-border text-center">
          <span className="text-xs text-muted">
            {isKo
              ? '템플릿을 클릭하면 에디터에 바로 로드됩니다'
              : 'Click a template to load it directly into the editor'}
          </span>
        </div>
      </div>
    </div>
  );
}
