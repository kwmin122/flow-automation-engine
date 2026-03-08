'use client';
import { useState } from 'react';
import { useI18n } from '@/lib/i18n';

const STEPS_KO = [
  { num: '1', title: '워크플로우 만들기', desc: '위의 "+ 새 워크플로우" 버튼을 눌러 편집기를 열어보세요.' },
  { num: '2', title: '노드 드래그 & 놓기', desc: '왼쪽 팔레트에서 원하는 노드를 끌어 캔버스에 놓으세요.' },
  { num: '3', title: '노드 연결하기', desc: '노드 아래 동그라미 → 다음 노드 위 동그라미로 드래그하면 연결됩니다.' },
  { num: '4', title: '설정 입력하기', desc: '노드를 클릭하면 오른쪽에 설정 패널이 열립니다. API 주소, 조건 등을 입력하세요.' },
  { num: '5', title: '저장 & 실행', desc: 'Ctrl+S로 저장 후 "실행" 버튼을 누르면 워크플로우가 동작합니다.' },
  { num: '6', title: '결과 확인', desc: '"실행 기록" 페이지에서 성공/실패, 각 노드별 결과를 확인할 수 있습니다.' },
];

const STEPS_EN = [
  { num: '1', title: 'Create a Workflow', desc: 'Click "+ New Workflow" above to open the visual editor.' },
  { num: '2', title: 'Drag & Drop Nodes', desc: 'Drag nodes from the left palette onto the canvas.' },
  { num: '3', title: 'Connect Nodes', desc: 'Drag from a bottom handle to the top handle of the next node.' },
  { num: '4', title: 'Configure Settings', desc: 'Click a node to open the settings panel. Enter API URLs, conditions, etc.' },
  { num: '5', title: 'Save & Run', desc: 'Press Ctrl+S to save, then click "Run" to execute the workflow.' },
  { num: '6', title: 'Check Results', desc: 'View success/failure and per-node results on the "Executions" page.' },
];

export function QuickStartGuide() {
  const { lang } = useI18n();
  const isKo = lang === 'ko';
  const [open, setOpen] = useState(true);
  const steps = isKo ? STEPS_KO : STEPS_EN;

  return (
    <div className="bg-white rounded-card border border-border overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-cream/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="w-8 h-8 bg-sage/10 rounded-full flex items-center justify-center text-sage text-sm font-bold">?</span>
          <span className="font-title text-base font-semibold text-primary">
            {isKo ? '처음이신가요? 빠른 시작 가이드' : 'New here? Quick Start Guide'}
          </span>
        </div>
        <span className={`text-muted text-sm transition-transform ${open ? 'rotate-180' : ''}`}>
          &#9660;
        </span>
      </button>

      {open && (
        <div className="px-6 pb-5 border-t border-border/50">
          <div className="grid grid-cols-2 gap-4 pt-4">
            {steps.map(step => (
              <div key={step.num} className="flex gap-3">
                <div className="w-7 h-7 bg-sage rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-white text-xs font-bold">{step.num}</span>
                </div>
                <div>
                  <p className="font-body text-sm font-semibold text-primary">{step.title}</p>
                  <p className="font-body text-xs text-secondary mt-0.5 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
