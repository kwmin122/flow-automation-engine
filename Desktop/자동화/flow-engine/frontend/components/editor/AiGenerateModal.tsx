'use client';
import { useState, useCallback } from 'react';
import { useI18n } from '@/lib/i18n';
import { WorkflowDefinition } from '@/lib/types';
import { generateNodeId } from '@/lib/flow-utils';

interface AiGenerateModalProps {
  onGenerate: (workflow: WorkflowDefinition) => void;
  onClose: () => void;
}

const EXAMPLES_KO = [
  '매일 아침 9시에 날씨 API를 호출하고 슬랙으로 알림 보내기',
  '웹훅으로 주문 데이터 받아서 DB 저장 후 이메일 알림',
  '파일 업로드 감지 → LLM으로 내용 요약 → 결과를 슬랙 전송',
  'API에서 데이터 가져와서 점수가 70 이상이면 합격 알림, 아니면 재검토 알림',
];

const EXAMPLES_EN = [
  'Call weather API every morning at 9am and send Slack notification',
  'Receive order data via webhook, save to DB, then email notification',
  'Detect file upload → Summarize with LLM → Send result to Slack',
  'Fetch data from API, if score >= 70 send pass notice, else review notice',
];

/**
 * Natural language → workflow nodes conversion.
 * Parses the user prompt to detect keywords and builds a matching workflow.
 * No external LLM API needed — runs entirely client-side.
 * When a backend LLM endpoint is available, replace buildWorkflowFromPrompt
 * with an API call.
 */
function buildWorkflowFromPrompt(prompt: string, isKo: boolean): WorkflowDefinition {
  const lower = prompt.toLowerCase();
  const nodes: WorkflowDefinition['nodes'] = [];
  let y = 100;

  const makeNode = (
    type: 'task' | 'control',
    name: string,
    taskType?: string,
    controlType?: string,
    config: Record<string, unknown> = {},
  ) => {
    const id = generateNodeId();
    const node: WorkflowDefinition['nodes'][number] = {
      id,
      type,
      name,
      config: { ...config, __position: { x: 250, y } },
    };
    if (taskType) node.task_type = taskType as WorkflowDefinition['nodes'][number]['task_type'];
    if (controlType) node.control_type = controlType as WorkflowDefinition['nodes'][number]['control_type'];
    y += 130;
    return node;
  };

  // Detect trigger type
  let triggerType: WorkflowDefinition['trigger']['type'] = 'manual';
  if (/webhook|웹훅/.test(lower)) triggerType = 'webhook';
  else if (/schedule|스케줄|매일|매시간|매주|cron|아침|저녁|주기/.test(lower)) triggerType = 'schedule';
  else if (/email|이메일|메일/.test(lower)) triggerType = 'email_received';
  else if (/파일|file|업로드|upload|감지|watch/.test(lower)) triggerType = 'file_watch';

  const triggerConfig: Record<string, unknown> = {};
  if (triggerType === 'schedule') {
    if (/9시|9am|아침/.test(lower)) triggerConfig.cron = '0 9 * * *';
    else if (/매시간|every hour/.test(lower)) triggerConfig.cron = '0 * * * *';
    else if (/5분|5 ?min/.test(lower)) triggerConfig.cron = '*/5 * * * *';
    else triggerConfig.cron = '0 9 * * *';
  }

  // Detect task nodes from keywords
  if (/api|호출|fetch|가져|call|요청|데이터/.test(lower)) {
    const urlMatch = lower.match(/https?:\/\/[^\s,]+/);
    nodes.push(makeNode('task', isKo ? 'API 호출' : 'API Call', 'api_call', undefined, {
      url: urlMatch ? urlMatch[0] : 'https://api.example.com/data',
      method: 'GET',
    }));
  }

  if (/llm|ai|gpt|claude|요약|분석|생성|summarize|analyze|generate/.test(lower)) {
    let promptText = isKo ? '다음 내용을 요약해 주세요: {{input}}' : 'Summarize the following: {{input}}';
    if (/분석|analyze/.test(lower)) promptText = isKo ? '다음 데이터를 분석해 주세요: {{input}}' : 'Analyze the following data: {{input}}';
    nodes.push(makeNode('task', isKo ? 'AI 분석' : 'AI Analysis', 'llm', undefined, {
      model: 'gpt-4',
      prompt: promptText,
    }));
  }

  if (/db|데이터베이스|저장|save|store|insert/.test(lower)) {
    nodes.push(makeNode('task', isKo ? 'DB 저장' : 'Save to DB', 'db_operation', undefined, {
      operation: 'insert',
      table: 'results',
    }));
  }

  if (/transform|변환|가공|format|map/.test(lower)) {
    nodes.push(makeNode('task', isKo ? '데이터 변환' : 'Transform Data', 'transform', undefined, {
      expression: '$.data',
    }));
  }

  if (/code|코드|실행|script|execute/.test(lower) && !/code_execute/.test(lower)) {
    nodes.push(makeNode('task', isKo ? '코드 실행' : 'Code Execute', 'code_execute', undefined, {
      language: 'javascript',
      code: '// your code here\nreturn input;',
    }));
  }

  // Decision / branch
  if (/조건|if|분기|decision|이상|이하|미만|초과|>=|<=|>|<|score|점수/.test(lower)) {
    const condMatch = lower.match(/(점수|score)\s*(?:가|이)?\s*(>=?|<=?|이상|이하|미만|초과)\s*(\d+)/);
    let condition = 'score >= 70';
    if (condMatch) {
      const field = condMatch[1] === '점수' ? 'score' : condMatch[1];
      let op = condMatch[2];
      if (op === '이상') op = '>=';
      else if (op === '이하') op = '<=';
      else if (op === '미만') op = '<';
      else if (op === '초과') op = '>';
      condition = `${field} ${op} ${condMatch[3]}`;
    }
    nodes.push(makeNode('control', isKo ? '조건 분기' : 'Decision', undefined, 'decision', {
      condition,
    }));
  }

  // Notifications (can be multiple: slack, email, etc.)
  if (/알림|notify|슬랙|slack|전송|send|보내/.test(lower)) {
    const channel = /슬랙|slack/.test(lower) ? 'slack' : /이메일|email/.test(lower) ? 'email' : 'slack';
    nodes.push(makeNode('task', isKo ? `${channel === 'slack' ? '슬랙' : '이메일'} 알림` : `${channel} Notification`, 'notify', undefined, {
      channel,
      message: isKo ? '워크플로우 결과: {{result}}' : 'Workflow result: {{result}}',
    }));
  }

  // If second notification for branch (e.g., "아니면 재검토 알림")
  if (/아니면|else|otherwise|재검토/.test(lower) && nodes.some(n => n.control_type === 'decision')) {
    nodes.push(makeNode('task', isKo ? '재검토 알림' : 'Review Notification', 'notify', undefined, {
      channel: 'email',
      message: isKo ? '재검토가 필요합니다: {{result}}' : 'Review needed: {{result}}',
    }));
  }

  // Fallback: if no nodes detected, create a simple API + Notify workflow
  if (nodes.length === 0) {
    nodes.push(makeNode('task', isKo ? 'API 호출' : 'API Call', 'api_call', undefined, {
      url: 'https://api.example.com/data',
      method: 'GET',
    }));
    nodes.push(makeNode('task', isKo ? '알림 전송' : 'Send Notification', 'notify', undefined, {
      channel: 'slack',
      message: '{{result}}',
    }));
  }

  // Wire up next pointers (linear chain)
  for (let i = 0; i < nodes.length - 1; i++) {
    nodes[i].next = nodes[i + 1].id;
  }

  // For decision nodes, set on_true/on_false
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].control_type === 'decision') {
      const trueTarget = nodes[i + 1];
      const falseTarget = nodes[i + 2];
      if (trueTarget) nodes[i].config.on_true = trueTarget.id;
      if (falseTarget) nodes[i].config.on_false = falseTarget.id;
      // Remove linear next so decision uses branches
      delete nodes[i].next;
    }
  }

  return {
    id: `wf_${crypto.randomUUID().slice(0, 12)}`,
    name: prompt.slice(0, 40) + (prompt.length > 40 ? '...' : ''),
    version: 1,
    trigger: { type: triggerType, config: triggerConfig },
    nodes,
  };
}

export function AiGenerateModal({ onGenerate, onClose }: AiGenerateModalProps) {
  const { lang } = useI18n();
  const isKo = lang === 'ko';
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<WorkflowDefinition | null>(null);
  const examples = isKo ? EXAMPLES_KO : EXAMPLES_EN;

  const handleGenerate = useCallback(() => {
    if (!prompt.trim()) return;
    setLoading(true);
    // Simulate short delay for UX
    setTimeout(() => {
      const wf = buildWorkflowFromPrompt(prompt, isKo);
      setPreview(wf);
      setLoading(false);
    }, 600);
  }, [prompt, isKo]);

  const handleApply = () => {
    if (preview) onGenerate(preview);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-card shadow-2xl w-[720px] max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 bg-purple/10 rounded-full flex items-center justify-center text-purple text-sm">&#9733;</span>
            <h2 className="font-title text-lg font-semibold text-primary">
              {isKo ? 'AI로 워크플로우 만들기' : 'Generate Workflow with AI'}
            </h2>
          </div>
          <button onClick={onClose} className="text-muted hover:text-primary text-lg">&#10005;</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Prompt input */}
          <div>
            <span className="text-[11px] font-semibold text-secondary block mb-1.5">
              {isKo ? '어떤 워크플로우를 만들고 싶으세요?' : 'What workflow would you like to create?'}
            </span>
            <textarea
              value={prompt}
              onChange={e => { setPrompt(e.target.value); setPreview(null); }}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleGenerate(); } }}
              placeholder={isKo
                ? '예: 매일 아침 9시에 날씨 API를 호출하고 슬랙으로 알림 보내기'
                : 'e.g. Call weather API every morning at 9am and send Slack notification'}
              className="w-full h-[80px] px-4 py-3 text-sm font-body bg-cream rounded-input border border-border outline-none resize-none focus:border-purple"
            />
          </div>

          {/* Example prompts */}
          <div>
            <span className="text-[10px] font-bold tracking-wider text-muted block mb-2">
              {isKo ? '예시 (클릭하여 사용)' : 'EXAMPLES (click to use)'}
            </span>
            <div className="flex flex-wrap gap-2">
              {examples.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => { setPrompt(ex); setPreview(null); }}
                  className="px-3 py-1.5 text-[11px] text-secondary bg-cream rounded-badge hover:bg-border hover:text-primary transition-colors text-left"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={!prompt.trim() || loading}
            className="w-full py-2.5 text-sm font-semibold text-white bg-purple rounded-badge hover:opacity-90 disabled:opacity-40 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {isKo ? '생성 중...' : 'Generating...'}
              </>
            ) : (
              <>{isKo ? '워크플로우 생성하기' : 'Generate Workflow'}</>
            )}
          </button>

          {/* Preview */}
          {preview && (
            <div className="border border-border rounded-input overflow-hidden">
              <div className="px-4 py-2.5 bg-sage/5 border-b border-border flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">
                  {isKo ? '생성 결과 미리보기' : 'Generated Preview'}
                </span>
                <span className="text-[10px] text-muted">
                  {preview.nodes.length} {isKo ? '개 노드' : 'nodes'} · {preview.trigger.type} trigger
                </span>
              </div>
              {/* Visual preview */}
              <div className="px-4 py-3 space-y-2">
                {/* Trigger */}
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-sage rounded-full flex items-center justify-center">
                    <span className="text-white text-[10px] font-bold">T</span>
                  </div>
                  <span className="text-xs font-medium text-primary">{preview.trigger.type}</span>
                  {typeof preview.trigger.config.cron === 'string' && (
                    <span className="text-[10px] text-muted font-mono">{preview.trigger.config.cron}</span>
                  )}
                </div>
                {/* Nodes */}
                {preview.nodes.map((node, i) => (
                  <div key={node.id} className="flex items-center gap-2 ml-3">
                    <div className="w-px h-4 bg-border ml-[11px]" />
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold ${
                      node.type === 'control' ? 'bg-purple' : 'bg-orange'
                    }`}>
                      {i + 1}
                    </div>
                    <span className="text-xs font-medium text-primary">{node.name}</span>
                    <span className="text-[10px] text-muted">
                      {node.task_type || node.control_type}
                    </span>
                  </div>
                ))}
              </div>
              {/* Raw JSON toggle */}
              <details className="border-t border-border">
                <summary className="px-4 py-2 text-[11px] text-sage cursor-pointer hover:bg-cream">
                  {isKo ? 'JSON 보기' : 'View JSON'}
                </summary>
                <pre className="px-4 py-2 text-[10px] font-mono text-secondary bg-cream max-h-[200px] overflow-auto">
                  {JSON.stringify(preview, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-secondary rounded-badge hover:bg-cream">
            {isKo ? '취소' : 'Cancel'}
          </button>
          <button
            onClick={handleApply}
            disabled={!preview}
            className="px-5 py-2 text-sm font-semibold text-white bg-sage rounded-badge hover:opacity-90 disabled:opacity-40"
          >
            {isKo ? '에디터에 적용' : 'Apply to Editor'}
          </button>
        </div>
      </div>
    </div>
  );
}
