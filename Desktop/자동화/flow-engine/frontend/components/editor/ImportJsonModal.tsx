'use client';
import { useState, useCallback, DragEvent } from 'react';
import { useI18n } from '@/lib/i18n';
import { WorkflowDefinition } from '@/lib/types';

interface ImportJsonModalProps {
  onImport: (workflow: WorkflowDefinition) => void;
  onClose: () => void;
}

export function ImportJsonModal({ onImport, onClose }: ImportJsonModalProps) {
  const { lang } = useI18n();
  const isKo = lang === 'ko';
  const [json, setJson] = useState('');
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const validate = useCallback((text: string): WorkflowDefinition | null => {
    try {
      const parsed = JSON.parse(text);
      if (!parsed.nodes || !Array.isArray(parsed.nodes)) {
        setError(isKo ? '"nodes" 배열이 필요합니다' : '"nodes" array is required');
        return null;
      }
      if (!parsed.trigger || !parsed.trigger.type) {
        setError(isKo ? '"trigger.type" 이 필요합니다' : '"trigger.type" is required');
        return null;
      }
      for (const node of parsed.nodes) {
        if (!node.id || !node.type || !node.name) {
          setError(isKo ? `노드에 id, type, name이 필요합니다` : `Each node needs id, type, name`);
          return null;
        }
      }
      setError('');
      return parsed as WorkflowDefinition;
    } catch {
      setError(isKo ? 'JSON 형식이 올바르지 않습니다' : 'Invalid JSON format');
      return null;
    }
  }, [isKo]);

  const handleImport = () => {
    const wf = validate(json);
    if (wf) onImport(wf);
  };

  const handleFile = useCallback((file: File) => {
    if (!file.name.endsWith('.json')) {
      setError(isKo ? '.json 파일만 지원합니다' : 'Only .json files are supported');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setJson(text);
      setError('');
    };
    reader.readAsText(file);
  }, [isKo]);

  const onDrop = useCallback((e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const SAMPLE = JSON.stringify({
    id: 'wf_sample_001',
    name: isKo ? '샘플 워크플로우' : 'Sample Workflow',
    version: 1,
    trigger: { type: 'manual', config: {} },
    nodes: [
      { id: 'node_1', type: 'task', name: 'API Call', task_type: 'api_call', config: { url: 'https://api.example.com', method: 'GET' } },
      { id: 'node_2', type: 'task', name: 'Notify', task_type: 'notify', config: { channel: 'slack' }, next: null },
    ],
  }, null, 2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-card shadow-2xl w-[680px] max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 bg-sage/10 rounded-full flex items-center justify-center text-sage text-sm font-bold">{'{}'}</span>
            <h2 className="font-title text-lg font-semibold text-primary">
              {isKo ? 'JSON으로 워크플로우 만들기' : 'Import Workflow from JSON'}
            </h2>
          </div>
          <button onClick={onClose} className="text-muted hover:text-primary text-lg">&#10005;</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Drop zone / file upload */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={`border-2 border-dashed rounded-input p-4 text-center transition-colors ${
              dragOver ? 'border-sage bg-sage/5' : 'border-border'
            }`}
          >
            <p className="text-sm text-secondary">
              {isKo ? '.json 파일을 여기에 드래그하거나' : 'Drag a .json file here, or'}
            </p>
            <label className="inline-block mt-2 px-4 py-1.5 text-xs font-medium text-sage bg-sage/10 rounded-badge cursor-pointer hover:bg-sage/20">
              {isKo ? '파일 선택' : 'Choose File'}
              <input type="file" accept=".json" className="hidden" onChange={e => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }} />
            </label>
          </div>

          {/* Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-semibold text-secondary">
                {isKo ? 'JSON 직접 입력' : 'Paste JSON directly'}
              </span>
              <button
                onClick={() => { setJson(SAMPLE); setError(''); }}
                className="text-[11px] text-sage hover:underline"
              >
                {isKo ? '샘플 채우기' : 'Fill sample'}
              </button>
            </div>
            <textarea
              value={json}
              onChange={e => { setJson(e.target.value); setError(''); }}
              placeholder={isKo ? '워크플로우 JSON을 여기에 붙여넣으세요...' : 'Paste workflow JSON here...'}
              className="w-full h-[280px] px-4 py-3 text-xs font-mono bg-cream rounded-input border border-border outline-none resize-none focus:border-sage"
              spellCheck={false}
            />
          </div>

          {error && (
            <div className="px-3 py-2 bg-error-light rounded-input text-xs text-error-red font-medium">{error}</div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-secondary rounded-badge hover:bg-cream">
            {isKo ? '취소' : 'Cancel'}
          </button>
          <button
            onClick={handleImport}
            disabled={!json.trim()}
            className="px-5 py-2 text-sm font-semibold text-white bg-sage rounded-badge hover:opacity-90 disabled:opacity-40"
          >
            {isKo ? '가져오기' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  );
}
