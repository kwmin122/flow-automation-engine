'use client';
import { useState, DragEvent } from 'react';
import { TRIGGER_TYPES, TASK_TYPES, CONTROL_TYPES } from '@/lib/constants';
import { useI18n } from '@/lib/i18n';

const SECTIONS = [
  { label: 'TRIGGERS', items: TRIGGER_TYPES, color: 'bg-sage' },
  { label: 'TASKS', items: TASK_TYPES, color: 'bg-orange' },
  { label: 'CONTROLS', items: CONTROL_TYPES, color: 'bg-purple' },
] as const;

const TIPS_KO = [
  { icon: '↕', text: '노드를 여기서 캔버스로 드래그하세요' },
  { icon: '🔗', text: '노드 핸들(동그라미)을 드래그해서 연결' },
  { icon: '⚙', text: '노드 클릭 → 오른쪽 속성 패널에서 설정' },
  { icon: '⌨', text: 'Ctrl+S 저장 · Ctrl+Z 되돌리기 · Ctrl+D 복제' },
  { icon: '🗑', text: 'Delete 키로 선택한 노드 삭제' },
];

const TIPS_EN = [
  { icon: '↕', text: 'Drag nodes from here onto the canvas' },
  { icon: '🔗', text: 'Drag node handles (circles) to connect' },
  { icon: '⚙', text: 'Click a node → configure in right panel' },
  { icon: '⌨', text: 'Ctrl+S save · Ctrl+Z undo · Ctrl+D duplicate' },
  { icon: '🗑', text: 'Delete key to remove selected node' },
];

export function NodePalette() {
  const [search, setSearch] = useState('');
  const [showGuide, setShowGuide] = useState(true);
  const { lang, t } = useI18n();
  const isKo = lang === 'ko';
  const tips = isKo ? TIPS_KO : TIPS_EN;

  const onDragStart = (
    e: DragEvent,
    item: { value: string; label: string },
    category: string,
  ) => {
    e.dataTransfer.setData(
      'application/flow-node',
      JSON.stringify({ ...item, category }),
    );
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-[240px] bg-white border-r border-border p-4 flex flex-col gap-4 overflow-y-auto">
      <h3 className="font-body text-sm font-bold text-primary">{t('palette.title')}</h3>
      <input
        type="text"
        placeholder={t('palette.search')}
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="px-3 py-2 text-xs font-body bg-cream rounded-input border-none outline-none"
      />
      {SECTIONS.map(section => {
        const filtered = section.items.filter(i =>
          i.label.toLowerCase().includes(search.toLowerCase()),
        );
        if (filtered.length === 0) return null;
        return (
          <div key={section.label}>
            <div className="text-[10px] font-bold tracking-wider text-muted mb-2">
              {t(`palette.${section.label.toLowerCase()}`)}
            </div>
            <div className="flex flex-col gap-1">
              {filtered.map(item => (
                <div
                  key={item.value}
                  draggable
                  onDragStart={e =>
                    onDragStart(
                      e,
                      item,
                      section.label.toLowerCase().slice(0, -1),
                    )
                  }
                  className="flex items-center gap-2.5 px-3 py-2 rounded-input hover:bg-cream cursor-grab active:cursor-grabbing"
                >
                  <div
                    className={`w-2 h-2 rounded-full ${section.color}`}
                  />
                  <span className="font-body text-xs text-primary">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* Inline Guide */}
      <div className="mt-auto border-t border-border/50 pt-3">
        <button
          onClick={() => setShowGuide(!showGuide)}
          className="w-full flex items-center justify-between text-[11px] font-semibold text-secondary hover:text-primary"
        >
          <span>{isKo ? '💡 사용 가이드' : '💡 Quick Tips'}</span>
          <span className={`transition-transform ${showGuide ? 'rotate-180' : ''}`}>&#9660;</span>
        </button>
        {showGuide && (
          <div className="mt-2 space-y-1.5">
            {tips.map((tip, i) => (
              <div key={i} className="flex items-start gap-2 px-1">
                <span className="text-[11px] shrink-0 mt-px">{tip.icon}</span>
                <span className="font-body text-[11px] text-secondary leading-snug">{tip.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
