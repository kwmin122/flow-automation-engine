'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useEditorStore } from '@/hooks/useEditorStore';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

interface EditorTopBarProps {
  name: string;
  version: number;
  onNameChange: (name: string) => void;
  onSave: () => Promise<void>;
  onRun: () => Promise<void>;
  onOpenJson?: () => void;
  onOpenAi?: () => void;
  onOpenTemplates?: () => void;
}

export function EditorTopBar({ name, version, onNameChange, onSave, onRun, onOpenJson, onOpenAi, onOpenTemplates }: EditorTopBarProps) {
  const router = useRouter();
  const { isDirty } = useEditorStore();
  const [editing, setEditing] = useState(false);
  const [showUnsaved, setShowUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleBack = () => {
    if (isDirty) {
      setShowUnsaved(true);
    } else {
      router.push('/workflows');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="h-14 bg-white border-b border-border flex items-center px-6 justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBack}
            className="w-9 h-9 bg-cream rounded-input flex items-center justify-center hover:bg-border"
          >
            <span className="text-primary">&larr;</span>
          </button>
          {editing ? (
            <input
              autoFocus
              value={name}
              onChange={e => onNameChange(e.target.value)}
              onBlur={() => setEditing(false)}
              onKeyDown={e => e.key === 'Enter' && setEditing(false)}
              className="font-title text-lg font-semibold text-primary bg-transparent border-b border-sage outline-none"
            />
          ) : (
            <span
              className="font-title text-lg font-semibold text-primary cursor-pointer"
              onDoubleClick={() => setEditing(true)}
            >
              {name}
            </span>
          )}
          <span className="px-2.5 py-1 text-[11px] font-medium text-secondary bg-cream rounded-badge">
            v{version}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenTemplates}
            className="px-3 py-2 text-xs font-medium text-orange bg-orange/10 rounded-badge hover:bg-orange/20"
            title="Templates"
          >
            &#9776; Templates
          </button>
          <button
            onClick={onOpenJson}
            className="px-3 py-2 text-xs font-medium text-secondary bg-cream rounded-badge hover:bg-border"
            title="Import JSON"
          >
            {'{ }'}
          </button>
          <button
            onClick={onOpenAi}
            className="px-3 py-2 text-xs font-medium text-purple bg-purple/10 rounded-badge hover:bg-purple/20"
            title="AI Generate"
          >
            &#9733; AI
          </button>
          <div className="w-px h-6 bg-border mx-1" />
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-primary bg-cream rounded-badge hover:bg-border disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button
            onClick={onRun}
            className="px-5 py-2 text-sm font-semibold text-white bg-sage rounded-badge hover:opacity-90"
          >
            &#9654; Run
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={showUnsaved}
        title="Unsaved Changes"
        message="You have unsaved changes. Leave without saving?"
        confirmLabel="Leave"
        onConfirm={() => router.push('/workflows')}
        onCancel={() => setShowUnsaved(false)}
      />
    </>
  );
}
