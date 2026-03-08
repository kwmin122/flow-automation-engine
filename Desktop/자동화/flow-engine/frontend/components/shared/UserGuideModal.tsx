'use client';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';

const STEPS = [
  {
    titleKo: '1. 워크플로우 만들기',
    titleEn: '1. Create a Workflow',
    descKo: 'Dashboard에서 "+ 새 워크플로우" 버튼을 클릭하세요.\n비주얼 편집기가 열리면, 왼쪽 팔레트에서 노드를 드래그하여 캔버스에 놓으세요.',
    descEn: 'Click "+ New Workflow" on the Dashboard.\nDrag nodes from the left palette onto the canvas.',
    icon: '1',
  },
  {
    titleKo: '2. 노드 연결하기',
    titleEn: '2. Connect Nodes',
    descKo: '노드 하단의 동그라미(핸들)를 클릭한 후, 다음 노드의 상단 핸들로 드래그하면 연결됩니다.\n실행 순서대로 연결하세요.',
    descEn: 'Click the circle (handle) at the bottom of a node and drag it to the top handle of the next node.\nConnect them in execution order.',
    icon: '2',
  },
  {
    titleKo: '3. 노드 설정하기',
    titleEn: '3. Configure Nodes',
    descKo: '노드를 클릭하면 오른쪽에 속성 패널이 나타납니다.\nAPI URL, LLM 프롬프트, 알림 채널 등 세부 설정을 입력하세요.',
    descEn: 'Click a node to open the properties panel on the right.\nEnter details like API URL, LLM prompt, notification channel, etc.',
    icon: '3',
  },
  {
    titleKo: '4. 저장하고 실행하기',
    titleEn: '4. Save & Run',
    descKo: '"저장" 버튼 또는 Ctrl+S로 저장한 뒤, "실행" 버튼을 누르세요.\n실행 결과는 "실행 기록" 페이지에서 확인할 수 있습니다.',
    descEn: 'Click "Save Draft" or press Ctrl+S, then click "Run".\nCheck results on the "Executions" page.',
    icon: '4',
  },
  {
    titleKo: '5. 실행 결과 확인',
    titleEn: '5. Check Results',
    descKo: '"실행 기록" 페이지에서 각 실행의 상태를 확인하세요.\n각 노드별 성공/실패, 소요 시간, 출력 데이터를 볼 수 있습니다.',
    descEn: 'On the "Executions" page, check the status of each run.\nYou can see success/failure, duration, and output data per node.',
    icon: '5',
  },
  {
    titleKo: '6. 예약 실행 (스케줄)',
    titleEn: '6. Schedule Runs',
    descKo: '"스케줄" 페이지에서 Cron 표현식으로 자동 실행을 예약할 수 있습니다.\n예: "*/5 * * * *" = 5분마다 실행',
    descEn: 'On the "Schedules" page, schedule automatic runs with Cron expressions.\nExample: "*/5 * * * *" = every 5 minutes',
    icon: '6',
  },
];

const SHORTCUTS = [
  { keys: 'Ctrl + S', descKo: '워크플로우 저장', descEn: 'Save workflow' },
  { keys: 'Ctrl + Z', descKo: '되돌리기 (Undo)', descEn: 'Undo' },
  { keys: 'Ctrl + Shift + Z', descKo: '다시하기 (Redo)', descEn: 'Redo' },
  { keys: 'Ctrl + D', descKo: '노드 복제', descEn: 'Duplicate node' },
  { keys: 'Delete', descKo: '노드 삭제', descEn: 'Delete node' },
  { keys: 'Enter (검색)', descKo: '워크플로우 검색', descEn: 'Search workflows' },
];

export function UserGuideModal({ onClose }: { onClose: () => void }) {
  const { lang } = useI18n();
  const isKo = lang === 'ko';
  const [tab, setTab] = useState<'steps' | 'shortcuts' | 'glossary'>('steps');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-card shadow-2xl w-[640px] max-h-[80vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-title text-xl font-semibold text-primary">
            {isKo ? '사용 가이드' : 'User Guide'}
          </h2>
          <button onClick={onClose} className="text-muted hover:text-primary text-lg">
            &#10005;
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border px-6">
          {[
            { id: 'steps' as const, ko: '시작하기', en: 'Getting Started' },
            { id: 'shortcuts' as const, ko: '단축키', en: 'Shortcuts' },
            { id: 'glossary' as const, ko: '용어 설명', en: 'Glossary' },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-3 text-sm font-body border-b-2 -mb-px ${
                tab === t.id
                  ? 'border-sage text-sage font-semibold'
                  : 'border-transparent text-secondary hover:text-primary'
              }`}
            >
              {isKo ? t.ko : t.en}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'steps' && (
            <div className="space-y-5">
              {STEPS.map((step, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-8 h-8 bg-sage rounded-full flex items-center justify-center shrink-0">
                    <span className="text-white text-sm font-bold">{step.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-body text-sm font-semibold text-primary">
                      {isKo ? step.titleKo : step.titleEn}
                    </h3>
                    <p className="font-body text-sm text-secondary mt-1 whitespace-pre-line">
                      {isKo ? step.descKo : step.descEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="space-y-2">
              {SHORTCUTS.map((s, i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                  <kbd className="px-2 py-1 bg-cream rounded text-xs font-mono text-primary">
                    {s.keys}
                  </kbd>
                  <span className="text-sm font-body text-secondary">
                    {isKo ? s.descKo : s.descEn}
                  </span>
                </div>
              ))}
            </div>
          )}

          {tab === 'glossary' && (
            <div className="space-y-3">
              {[
                { termKo: '워크플로우', termEn: 'Workflow', defKo: '여러 작업을 순서대로 자동 실행하는 흐름입니다. 예: "주문 접수 → 재고 확인 → 알림 전송"', defEn: 'A sequence of automated tasks. Example: "Order received → Check inventory → Send notification"' },
                { termKo: '노드', termEn: 'Node', defKo: '워크플로우 안의 개별 작업 단위입니다. 캔버스에서 박스로 표시됩니다.', defEn: 'An individual task unit in a workflow. Shown as a box on the canvas.' },
                { termKo: '트리거', termEn: 'Trigger', defKo: '워크플로우를 시작시키는 조건입니다. 수동, 웹훅, 스케줄 등이 있습니다.', defEn: 'A condition that starts a workflow. Types: Manual, Webhook, Schedule, etc.' },
                { termKo: '실행 (Execution)', termEn: 'Execution', defKo: '워크플로우가 한 번 돌아간 기록입니다. 성공/실패 여부와 결과를 확인할 수 있습니다.', defEn: 'A single run record of a workflow. Shows success/failure status and results.' },
                { termKo: '스케줄', termEn: 'Schedule', defKo: '정해진 시간에 자동으로 워크플로우를 실행하는 예약입니다. Cron 표현식을 사용합니다.', defEn: 'An automatic timed execution of a workflow using Cron expressions.' },
                { termKo: 'Decision (분기)', termEn: 'Decision', defKo: '조건에 따라 다른 경로로 이동하는 노드입니다. 예: "점수 >= 70이면 합격 경로"', defEn: 'A node that routes to different paths based on a condition. Example: "If score >= 70, go to pass path"' },
                { termKo: 'API Call', termEn: 'API Call', defKo: '외부 서비스에 HTTP 요청을 보내는 노드입니다. REST API 연동에 사용합니다.', defEn: 'A node that sends HTTP requests to external services for REST API integration.' },
                { termKo: 'LLM', termEn: 'LLM', defKo: 'AI 언어 모델(GPT, Claude)에 프롬프트를 보내고 응답을 받는 노드입니다.', defEn: 'A node that sends prompts to AI language models (GPT, Claude) and receives responses.' },
              ].map((item, i) => (
                <div key={i} className="bg-cream rounded-input p-3">
                  <span className="font-body text-sm font-semibold text-primary">
                    {isKo ? item.termKo : item.termEn}
                  </span>
                  <p className="font-body text-xs text-secondary mt-1">
                    {isKo ? item.defKo : item.defEn}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90"
          >
            {isKo ? '확인' : 'Got it'}
          </button>
        </div>
      </div>
    </div>
  );
}
