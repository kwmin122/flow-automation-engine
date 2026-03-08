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

      {/* Dynamic config: DB Operation */}
      {isTask && data.task_type === 'db_operation' && (
        <>
          <Field label="Operation">
            <select
              value={(config.operation as string) || 'query'}
              onChange={e => updateConfig('operation', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
            >
              {['query', 'insert', 'update', 'delete'].map(o => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </Field>
          <Field label="Table">
            <input
              value={(config.table as string) || ''}
              onChange={e => updateConfig('table', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="users"
            />
          </Field>
          <Field label="Query / Filter">
            <textarea
              value={(config.query as string) || ''}
              onChange={e => updateConfig('query', e.target.value)}
              rows={2}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none resize-none"
              placeholder="SELECT * FROM ..."
            />
          </Field>
        </>
      )}

      {/* Dynamic config: Transform */}
      {isTask && data.task_type === 'transform' && (
        <>
          <Field label="Expression">
            <textarea
              value={(config.expression as string) || ''}
              onChange={e => updateConfig('expression', e.target.value)}
              rows={3}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none resize-none"
              placeholder="data.items.map(i => i.name)"
            />
          </Field>
        </>
      )}

      {/* Dynamic config: File Generate */}
      {isTask && data.task_type === 'file_generate' && (
        <>
          <Field label="Format">
            <select
              value={(config.format as string) || 'pdf'}
              onChange={e => updateConfig('format', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
            >
              {['pdf', 'csv', 'xlsx', 'json'].map(f => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Field>
          <Field label="Template">
            <input
              value={(config.template as string) || ''}
              onChange={e => updateConfig('template', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="report_template"
            />
          </Field>
        </>
      )}

      {/* Dynamic config: Code Execute */}
      {isTask && data.task_type === 'code_execute' && (
        <>
          <Field label="Language">
            <select
              value={(config.language as string) || 'javascript'}
              onChange={e => updateConfig('language', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
            >
              {['javascript', 'python'].map(l => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Code">
            <textarea
              value={(config.code as string) || ''}
              onChange={e => updateConfig('code', e.target.value)}
              rows={4}
              className="w-full px-3 py-2.5 text-sm font-mono text-xs bg-cream rounded-input outline-none resize-none"
              placeholder="return data.value * 2;"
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

      {/* Switch */}
      {isControl && data.control_type === 'switch' && (
        <>
          <Field label="Expression">
            <input
              value={(config.expression as string) || ''}
              onChange={e => updateConfig('expression', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="status"
            />
          </Field>
          <Field label="Cases (JSON)">
            <textarea
              value={(config.cases as string) || ''}
              onChange={e => updateConfig('cases', e.target.value)}
              rows={3}
              className="w-full px-3 py-2.5 text-sm font-mono text-xs bg-cream rounded-input outline-none resize-none"
              placeholder='{"approved": "node_1", "rejected": "node_2"}'
            />
          </Field>
        </>
      )}

      {/* Loop */}
      {isControl && data.control_type === 'loop' && (
        <>
          <Field label="Collection">
            <input
              value={(config.collection as string) || ''}
              onChange={e => updateConfig('collection', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="data.items"
            />
          </Field>
          <Field label="Iterator Variable">
            <input
              value={(config.iterator_var as string) || 'item'}
              onChange={e => updateConfig('iterator_var', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
            />
          </Field>
          <Field label="Body Node">
            <input
              value={(config.body as string) || ''}
              onChange={e => updateConfig('body', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="node_id"
            />
          </Field>
        </>
      )}

      {/* Parallel */}
      {isControl && data.control_type === 'parallel' && (
        <Field label="Branches (comma-separated node IDs)">
          <input
            value={(config.branches as string) || ''}
            onChange={e => updateConfig('branches', e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
            placeholder="node_a, node_b, node_c"
          />
        </Field>
      )}

      {/* Wait */}
      {isControl && data.control_type === 'wait' && (
        <>
          <Field label="Duration">
            <input
              value={(config.duration as string) || ''}
              onChange={e => updateConfig('duration', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="30s"
            />
          </Field>
          <Field label="Wait For (event)">
            <input
              value={(config.wait_for as string) || ''}
              onChange={e => updateConfig('wait_for', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="approval_received"
            />
          </Field>
        </>
      )}

      {/* Common fields: Timeout, On Error */}
      {!isTrigger && (
        <>
          <div className="border-t border-border pt-4 mt-1" />
          <Field label="Timeout">
            <input
              value={(data.timeout as string) || ''}
              onChange={e => update('timeout', e.target.value || undefined)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="30s"
            />
          </Field>
          <Field label="On Error (node ID)">
            <input
              value={(data.on_error as string) || ''}
              onChange={e => update('on_error', e.target.value || undefined)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
              placeholder="error_handler_node"
            />
          </Field>
        </>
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
          min={1}
          max={10}
          value={retry.max_attempts}
          onChange={e =>
            update('retry', { ...retry, max_attempts: Math.max(1, Math.min(10, parseInt(e.target.value, 10) || 1)) })
          }
          className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none"
        />
      </Field>
      <Field label="Delay (ms)">
        <input
          type="number"
          min={100}
          max={60000}
          value={retry.delay_ms}
          onChange={e =>
            update('retry', { ...retry, delay_ms: Math.max(100, Math.min(60000, parseInt(e.target.value, 10) || 1000)) })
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
