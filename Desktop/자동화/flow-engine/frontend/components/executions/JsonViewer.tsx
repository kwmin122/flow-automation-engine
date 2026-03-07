'use client';
import { useState } from 'react';

interface JsonViewerProps {
  label: string;
  data: unknown;
  defaultOpen?: boolean;
}

export function JsonViewer({ label, data, defaultOpen = false }: JsonViewerProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-border rounded-input overflow-hidden">
      <button onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-cream hover:bg-border/50 text-sm font-medium text-primary">
        {label}
        <span className="text-muted">{open ? '\u25BE' : '\u25B8'}</span>
      </button>
      {open && (
        <pre className="px-4 py-3 text-xs font-mono text-secondary bg-white overflow-x-auto max-h-64">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}
