'use client';
import { useEditorStore } from '@/hooks/useEditorStore';
import { TASK_TYPES, CONTROL_TYPES, TRIGGER_TYPES } from '@/lib/constants';

export function PropertiesPanel() {
  const { nodes, selectedNodeId, selectNode, updateNodeData, deleteNode } = useEditorStore();

  const node = nodes.find(n => n.id === selectedNodeId);
  if (!node) return null;

  const data = node.data as Record<string, unknown>;
  const isTrigger = node.type === 'triggerNode';
  const isTask = data.nodeType === 'task';
  const isControl = data.nodeType === 'control';
  const config = (data.config as Record<string, unknown>) || {};

  const update = (key: string, value: unknown) => {
    updateNodeData(node.id, { [key]: value });
  };

  const updateConfig = (key: string, value: unknown) => {
    updateNodeData(node.id, { config: { ...config, [key]: value } });
  };

  return (
    <div className="w-[300px] bg-white border-l border-border p-5 flex flex-col gap-5 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h3 className="font-body text-sm font-bold text-primary">Properties</h3>
        <button onClick={() => selectNode(null)} className="text-muted hover:text-primary">
          &#10005;
        </button>
      </div>

      {/* Name */}
      <Field label="Node Name">
        <input
          value={(data.name as string) || ''}
          onChange={e => update('name', e.target.value)}
          className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
        />
      </Field>

      {/* ID */}
      <Field label="Node ID">
        <div className="flex items-center gap-2">
          <span className="flex-1 px-3 py-2.5 text-sm font-body bg-cream rounded-input text-secondary truncate">
            {node.id}
          </span>
          <button
            onClick={() => navigator.clipboard.writeText(node.id)}
            className="text-xs text-sage"
          >
            Copy
          </button>
        </div>
      </Field>

      {/* Type selectors */}
      {isTrigger && (
        <Field label="Trigger Type">
          <select
            value={((data.trigger as Record<string, unknown>)?.type as string) || ''}
            onChange={e =>
              update('trigger', {
                ...(data.trigger as Record<string, unknown>),
                type: e.target.value,
              })
            }
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
          >
            {TRIGGER_TYPES.map(t => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
      )}

      {isTask && (
        <Field label="Task Type">
          <select
            value={(data.task_type as string) || ''}
            onChange={e => update('task_type', e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
          >
            {TASK_TYPES.map(t => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
      )}

      {isControl && (
        <Field label="Control Type">
          <select
            value={(data.control_type as string) || ''}
            onChange={e => update('control_type', e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
          >
            {CONTROL_TYPES.map(t => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
      )}

      {/* Dynamic config: LLM */}
      {isTask && data.task_type === 'llm' && (
        <>
          <Field label="Provider">
            <select
              value={(config.provider as string) || 'openai'}
              onChange={e => updateConfig('provider', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
            >
              <option value="openai">OpenAI</option>
              <option value="claude">Claude</option>
            </select>
          </Field>
          <Field label="Model">
            <input
              value={(config.model as string) || ''}
              onChange={e => updateConfig('model', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="gpt-4o-mini"
            />
          </Field>
          <Field label="Prompt">
            <textarea
              value={(config.prompt as string) || ''}
              onChange={e => updateConfig('prompt', e.target.value)}
              rows={3}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none resize-none"
            />
          </Field>
        </>
      )}

      {/* Dynamic config: API Call */}
      {isTask && data.task_type === 'api_call' && (
        <>
          <Field label="URL">
            <input
              value={(config.url as string) || ''}
              onChange={e => updateConfig('url', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="https://..."
            />
          </Field>
          <Field label="Method">
            <select
              value={(config.method as string) || 'GET'}
              onChange={e => updateConfig('method', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
            >
              {['GET', 'POST', 'PUT', 'DELETE'].map(m => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </Field>
        </>
      )}

      {/* Dynamic config: Notify */}
      {isTask && data.task_type === 'notify' && (
        <>
          <Field label="Channel">
            <select
              value={(config.channel as string) || 'console'}
              onChange={e => updateConfig('channel', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
            >
              {['console', 'slack', 'email'].map(c => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Message">
            <textarea
              value={(config.message as string) || ''}
              onChange={e => updateConfig('message', e.target.value)}
              rows={2}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none resize-none"
            />
          </Field>
        </>
      )}

      {/* Decision condition */}
      {isControl && data.control_type === 'decision' && (
        <Field label="Condition">
          <input
            value={(config.condition as string) || ''}
            onChange={e => updateConfig('condition', e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
            placeholder="score >= 70"
          />
        </Field>
      )}

      {/* Retry */}
      {!isTrigger && (
        <>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!data.retry}
              onChange={e => {
                if (e.target.checked)
                  update('retry', { max_attempts: 3, backoff: 'linear', delay_ms: 1000 });
                else update('retry', undefined);
              }}
            />
            <span className="text-xs font-body text-secondary">Enable Retry</span>
          </div>
          {data.retry && <RetryFields retry={data.retry as RetryConfig} update={update} />}
        </>
      )}

      {/* Delete */}
      {!isTrigger && (
        <button
          onClick={() => deleteNode(node.id)}
          className="mt-4 w-full py-2 text-sm font-medium text-error-red bg-error-light rounded-input hover:opacity-80"
        >
          Delete Node
        </button>
      )}
    </div>
  );
}

interface RetryConfig {
  max_attempts: number;
  backoff: string;
  delay_ms: number;
}

function RetryFields({
  retry,
  update,
}: {
  retry: RetryConfig;
  update: (key: string, value: unknown) => void;
}) {
  return (
    <div className="flex gap-3">
      <Field label="Max Retries">
        <input
          type="number"
          value={retry.max_attempts}
          onChange={e =>
            update('retry', { ...retry, max_attempts: parseInt(e.target.value) })
          }
          className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
        />
      </Field>
      <Field label="Delay (ms)">
        <input
          type="number"
          value={retry.delay_ms}
          onChange={e =>
            update('retry', { ...retry, delay_ms: parseInt(e.target.value) })
          }
          className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
        />
      </Field>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold text-secondary">{label}</span>
      {children}
    </div>
  );
}
