'use client';
import { useState, DragEvent } from 'react';
import { TRIGGER_TYPES, TASK_TYPES, CONTROL_TYPES } from '@/lib/constants';

const SECTIONS = [
  { label: 'TRIGGERS', items: TRIGGER_TYPES, color: 'bg-sage' },
  { label: 'TASKS', items: TASK_TYPES, color: 'bg-orange' },
  { label: 'CONTROLS', items: CONTROL_TYPES, color: 'bg-purple' },
] as const;

export function NodePalette() {
  const [search, setSearch] = useState('');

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
    <div className="w-[240px] bg-white border-r border-border p-4 flex flex-col gap-5 overflow-y-auto">
      <h3 className="font-body text-sm font-bold text-primary">Nodes</h3>
      <input
        type="text"
        placeholder="Search nodes..."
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
              {section.label}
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
    </div>
  );
}
