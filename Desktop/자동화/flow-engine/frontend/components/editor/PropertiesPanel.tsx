'use client';
import { useState } from 'react';
import { useEditorStore } from '@/hooks/useEditorStore';
import { useI18n } from '@/lib/i18n';
import { TASK_TYPES, CONTROL_TYPES, TRIGGER_TYPES } from '@/lib/constants';

export function PropertiesPanel() {
  const { nodes, selectedNodeId, selectNode, updateNodeData, deleteNode } = useEditorStore();
  const { lang } = useI18n();
  const isKo = lang === 'ko';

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
    <div className="w-[320px] bg-white border-l border-border p-5 flex flex-col gap-4 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h3 className="font-body text-sm font-bold text-primary">
          {isKo ? '속성' : 'Properties'}
        </h3>
        <button onClick={() => selectNode(null)} className="text-muted hover:text-primary">
          &#10005;
        </button>
      </div>

      {/* Name */}
      <Field label={isKo ? '노드 이름' : 'Node Name'}>
        <input
          value={(data.name as string) || ''}
          onChange={e => update('name', e.target.value)}
          className="input-field"
        />
      </Field>

      {/* ID */}
      <Field label={isKo ? '노드 ID' : 'Node ID'}>
        <div className="flex items-center gap-2">
          <span className="flex-1 px-3 py-2 text-xs font-mono bg-cream rounded-input text-secondary truncate">
            {node.id}
          </span>
          <button
            onClick={() => navigator.clipboard.writeText(node.id)}
            className="text-[10px] text-sage hover:underline shrink-0"
          >
            {isKo ? '복사' : 'Copy'}
          </button>
        </div>
      </Field>

      {/* Type selectors */}
      {isTrigger && (
        <Field label={isKo ? '트리거 유형' : 'Trigger Type'}>
          <select
            value={((data.trigger as Record<string, unknown>)?.type as string) || ''}
            onChange={e =>
              update('trigger', {
                ...(data.trigger as Record<string, unknown>),
                type: e.target.value,
              })
            }
            className="input-field"
          >
            {TRIGGER_TYPES.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </Field>
      )}

      {isTask && (
        <Field label={isKo ? '작업 유형' : 'Task Type'}>
          <select
            value={(data.task_type as string) || ''}
            onChange={e => update('task_type', e.target.value)}
            className="input-field"
          >
            {TASK_TYPES.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </Field>
      )}

      {isControl && (
        <Field label={isKo ? '제어 유형' : 'Control Type'}>
          <select
            value={(data.control_type as string) || ''}
            onChange={e => update('control_type', e.target.value)}
            className="input-field"
          >
            {CONTROL_TYPES.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </Field>
      )}

      <div className="border-t border-border" />

      {/* ========= API CALL — n8n style ========= */}
      {isTask && data.task_type === 'api_call' && (
        <ApiCallConfig config={config} updateConfig={updateConfig} isKo={isKo} />
      )}

      {/* ========= LLM — n8n AI style ========= */}
      {isTask && data.task_type === 'llm' && (
        <LlmConfig config={config} updateConfig={updateConfig} isKo={isKo} />
      )}

      {/* ========= NOTIFY — expanded channels ========= */}
      {isTask && data.task_type === 'notify' && (
        <NotifyConfig config={config} updateConfig={updateConfig} isKo={isKo} />
      )}

      {/* DB Operation */}
      {isTask && data.task_type === 'db_operation' && (
        <DbConfig config={config} updateConfig={updateConfig} isKo={isKo} />
      )}

      {/* Transform */}
      {isTask && data.task_type === 'transform' && (
        <Field label={isKo ? '변환 표현식' : 'Expression'}>
          <textarea
            value={(config.expression as string) || ''}
            onChange={e => updateConfig('expression', e.target.value)}
            rows={3}
            className="input-field font-mono !text-xs resize-none"
            placeholder="data.items.map(i => i.name)"
          />
          <p className="text-[10px] text-muted mt-1">
            {isKo ? '{{변수명}} 으로 이전 노드 데이터 참조' : 'Use {{variable}} to reference previous node data'}
          </p>
        </Field>
      )}

      {/* File Generate */}
      {isTask && data.task_type === 'file_generate' && (
        <>
          <Field label={isKo ? '파일 형식' : 'Format'}>
            <select value={(config.format as string) || 'pdf'} onChange={e => updateConfig('format', e.target.value)} className="input-field">
              {['pdf', 'csv', 'xlsx', 'json', 'html', 'txt'].map(f => <option key={f}>{f}</option>)}
            </select>
          </Field>
          <Field label={isKo ? '템플릿 이름' : 'Template'}>
            <input value={(config.template as string) || ''} onChange={e => updateConfig('template', e.target.value)} className="input-field" placeholder="report_template" />
          </Field>
          <Field label={isKo ? '파일명' : 'File Name'}>
            <input value={(config.filename as string) || ''} onChange={e => updateConfig('filename', e.target.value)} className="input-field" placeholder="output.pdf" />
          </Field>
        </>
      )}

      {/* Code Execute */}
      {isTask && data.task_type === 'code_execute' && (
        <>
          <Field label={isKo ? '언어' : 'Language'}>
            <select value={(config.language as string) || 'javascript'} onChange={e => updateConfig('language', e.target.value)} className="input-field">
              {['javascript', 'python', 'typescript'].map(l => <option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label={isKo ? '코드' : 'Code'}>
            <textarea
              value={(config.code as string) || ''}
              onChange={e => updateConfig('code', e.target.value)}
              rows={6}
              className="input-field font-mono !text-xs resize-none"
              placeholder={`// input: previous node output\n// return your result\nreturn input;`}
              spellCheck={false}
            />
          </Field>
          <Field label={isKo ? 'npm 패키지 (쉼표 구분)' : 'npm packages (comma-separated)'}>
            <input value={(config.packages as string) || ''} onChange={e => updateConfig('packages', e.target.value)} className="input-field" placeholder="lodash, dayjs" />
          </Field>
        </>
      )}

      {/* OpenClaw */}
      {isTask && data.task_type === 'openclaw' && (
        <>
          <Field label={isKo ? '엔드포인트' : 'Endpoint'}>
            <input value={(config.endpoint as string) || ''} onChange={e => updateConfig('endpoint', e.target.value)} className="input-field" placeholder="https://openclaw.example.com/api" />
          </Field>
          <Field label={isKo ? '액션' : 'Action'}>
            <input value={(config.action as string) || ''} onChange={e => updateConfig('action', e.target.value)} className="input-field" placeholder="extract_clauses" />
          </Field>
          <Field label={isKo ? '입력 데이터' : 'Input Data'}>
            <textarea value={(config.input_data as string) || ''} onChange={e => updateConfig('input_data', e.target.value)} rows={2} className="input-field resize-none font-mono !text-xs" placeholder='{"document": "{{file_url}}"}' />
          </Field>
        </>
      )}

      {/* Decision — n8n-style condition builder */}
      {isControl && data.control_type === 'decision' && (
        <DecisionConfig config={config} updateConfig={updateConfig} isKo={isKo} />
      )}

      {/* Switch */}
      {isControl && data.control_type === 'switch' && (
        <>
          <Field label={isKo ? '평가 표현식' : 'Expression'}>
            <input value={(config.expression as string) || ''} onChange={e => updateConfig('expression', e.target.value)} className="input-field" placeholder="status" />
          </Field>
          <Field label={isKo ? '케이스 (JSON)' : 'Cases (JSON)'}>
            <textarea
              value={(config.cases as string) || ''}
              onChange={e => updateConfig('cases', e.target.value)}
              rows={3}
              className="input-field font-mono !text-xs resize-none"
              placeholder='{"approved": "node_1", "rejected": "node_2"}'
            />
          </Field>
          <Field label={isKo ? '기본 경로 (node ID)' : 'Default Route (node ID)'}>
            <input value={(config.default_route as string) || ''} onChange={e => updateConfig('default_route', e.target.value)} className="input-field" placeholder="node_fallback" />
          </Field>
        </>
      )}

      {/* Loop */}
      {isControl && data.control_type === 'loop' && (
        <>
          <Field label={isKo ? '반복 대상 (컬렉션)' : 'Collection'}>
            <input value={(config.collection as string) || ''} onChange={e => updateConfig('collection', e.target.value)} className="input-field" placeholder="data.items" />
          </Field>
          <Field label={isKo ? '반복 변수명' : 'Iterator Variable'}>
            <input value={(config.iterator_var as string) || 'item'} onChange={e => updateConfig('iterator_var', e.target.value)} className="input-field" />
          </Field>
          <Field label={isKo ? '최대 반복 횟수' : 'Max Iterations'}>
            <input type="number" min={1} max={10000} value={(config.max_iterations as number) || 1000} onChange={e => updateConfig('max_iterations', parseInt(e.target.value, 10) || 1000)} className="input-field" />
          </Field>
          <Field label={isKo ? '실행할 노드 ID' : 'Body Node ID'}>
            <input value={(config.body as string) || ''} onChange={e => updateConfig('body', e.target.value)} className="input-field" placeholder="node_id" />
          </Field>
        </>
      )}

      {/* Parallel */}
      {isControl && data.control_type === 'parallel' && (
        <>
          <Field label={isKo ? '병렬 실행 노드 (쉼표 구분)' : 'Branch Nodes (comma-separated)'}>
            <input value={(config.branches as string) || ''} onChange={e => updateConfig('branches', e.target.value)} className="input-field" placeholder="node_a, node_b, node_c" />
          </Field>
          <Field label={isKo ? '대기 모드' : 'Wait Mode'}>
            <select value={(config.wait_mode as string) || 'all'} onChange={e => updateConfig('wait_mode', e.target.value)} className="input-field">
              <option value="all">{isKo ? '전체 완료 대기' : 'Wait for all'}</option>
              <option value="first">{isKo ? '첫 번째 완료 시' : 'First completed'}</option>
            </select>
          </Field>
        </>
      )}

      {/* Wait */}
      {isControl && data.control_type === 'wait' && (
        <>
          <Field label={isKo ? '대기 시간' : 'Duration'}>
            <input value={(config.duration as string) || ''} onChange={e => updateConfig('duration', e.target.value)} className="input-field" placeholder="30s" />
          </Field>
          <Field label={isKo ? '이벤트 대기' : 'Wait For Event'}>
            <input value={(config.wait_for as string) || ''} onChange={e => updateConfig('wait_for', e.target.value)} className="input-field" placeholder="approval_received" />
          </Field>
        </>
      )}

      {/* Common: Timeout, OnError, Retry */}
      {!isTrigger && (
        <>
          <div className="border-t border-border pt-3 mt-1" />
          <Field label={isKo ? '타임아웃' : 'Timeout'}>
            <input
              value={(data.timeout as string) || ''}
              onChange={e => update('timeout', e.target.value || undefined)}
              className="input-field"
              placeholder="30s"
            />
          </Field>
          <Field label={isKo ? '에러 시 이동 노드 ID' : 'On Error (node ID)'}>
            <input
              value={(data.on_error as string) || ''}
              onChange={e => update('on_error', e.target.value || undefined)}
              className="input-field"
              placeholder="error_handler_node"
            />
          </Field>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!data.retry}
              onChange={e => {
                if (e.target.checked)
                  update('retry', { max_attempts: 3, backoff: 'linear', delay_ms: 1000 });
                else update('retry', undefined);
              }}
              className="accent-sage"
            />
            <span className="text-xs font-body text-secondary">
              {isKo ? '재시도 활성화' : 'Enable Retry'}
            </span>
          </div>
          {data.retry && <RetryFields retry={data.retry as RetryConfig} update={update} isKo={isKo} />}

          <button
            onClick={() => deleteNode(node.id)}
            className="mt-3 w-full py-2 text-sm font-medium text-error-red bg-error-light rounded-input hover:opacity-80"
          >
            {isKo ? '노드 삭제' : 'Delete Node'}
          </button>
        </>
      )}
    </div>
  );
}

/* ============================================================
   n8n-style API Call Config
   ============================================================ */
function ApiCallConfig({ config, updateConfig, isKo }: ConfigProps) {
  const [activeTab, setActiveTab] = useState<'params' | 'headers' | 'body' | 'auth'>('params');
  const headers = (config.headers as KV[]) || [];
  const params = (config.params as KV[]) || [];

  const addKV = (field: 'headers' | 'params') => {
    const arr = field === 'headers' ? [...headers] : [...params];
    arr.push({ key: '', value: '' });
    updateConfig(field, arr);
  };

  const updateKV = (field: 'headers' | 'params', idx: number, k: string, v: string) => {
    const arr = field === 'headers' ? [...headers] : [...params];
    arr[idx] = { key: k, value: v };
    updateConfig(field, arr);
  };

  const removeKV = (field: 'headers' | 'params', idx: number) => {
    const arr = field === 'headers' ? [...headers] : [...params];
    arr.splice(idx, 1);
    updateConfig(field, arr);
  };

  return (
    <>
      <Field label="URL">
        <input value={(config.url as string) || ''} onChange={e => updateConfig('url', e.target.value)} className="input-field" placeholder="https://api.example.com/data" />
      </Field>
      <Field label={isKo ? '메서드' : 'Method'}>
        <div className="flex gap-1">
          {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => (
            <button
              key={m}
              onClick={() => updateConfig('method', m)}
              className={`flex-1 py-1.5 text-[11px] font-bold rounded-input transition-colors ${
                (config.method || 'GET') === m
                  ? 'bg-sage text-white'
                  : 'bg-cream text-secondary hover:bg-border'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </Field>

      {/* Tabs */}
      <div className="flex border-b border-border">
        {(['params', 'headers', 'body', 'auth'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2 text-[11px] font-medium border-b-2 -mb-px transition-colors ${
              activeTab === tab
                ? 'border-sage text-sage'
                : 'border-transparent text-muted hover:text-secondary'
            }`}
          >
            {tab === 'params' ? (isKo ? '파라미터' : 'Params') :
             tab === 'headers' ? 'Headers' :
             tab === 'body' ? 'Body' : 'Auth'}
            {tab === 'headers' && headers.length > 0 && (
              <span className="ml-1 w-4 h-4 text-[9px] bg-sage/20 rounded-full inline-flex items-center justify-center">{headers.length}</span>
            )}
            {tab === 'params' && params.length > 0 && (
              <span className="ml-1 w-4 h-4 text-[9px] bg-sage/20 rounded-full inline-flex items-center justify-center">{params.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* Params */}
      {activeTab === 'params' && (
        <KVEditor items={params} field="params" addKV={addKV} updateKV={updateKV} removeKV={removeKV} isKo={isKo} />
      )}

      {/* Headers */}
      {activeTab === 'headers' && (
        <KVEditor items={headers} field="headers" addKV={addKV} updateKV={updateKV} removeKV={removeKV} isKo={isKo} />
      )}

      {/* Body */}
      {activeTab === 'body' && (
        <>
          <Field label={isKo ? '본문 유형' : 'Body Type'}>
            <select value={(config.body_type as string) || 'json'} onChange={e => updateConfig('body_type', e.target.value)} className="input-field">
              <option value="json">JSON</option>
              <option value="form">Form Data</option>
              <option value="raw">Raw Text</option>
              <option value="none">None</option>
            </select>
          </Field>
          {(config.body_type || 'json') !== 'none' && (
            <Field label={isKo ? '본문 내용' : 'Body Content'}>
              <textarea
                value={(config.body as string) || ''}
                onChange={e => updateConfig('body', e.target.value)}
                rows={4}
                className="input-field font-mono !text-xs resize-none"
                placeholder='{"key": "value"}'
                spellCheck={false}
              />
            </Field>
          )}
        </>
      )}

      {/* Auth */}
      {activeTab === 'auth' && (
        <>
          <Field label={isKo ? '인증 유형' : 'Auth Type'}>
            <select value={(config.auth_type as string) || 'none'} onChange={e => updateConfig('auth_type', e.target.value)} className="input-field">
              <option value="none">{isKo ? '없음' : 'None'}</option>
              <option value="bearer">Bearer Token</option>
              <option value="basic">Basic Auth</option>
              <option value="api_key">API Key</option>
              <option value="oauth2">OAuth 2.0</option>
            </select>
          </Field>
          {config.auth_type === 'bearer' && (
            <Field label="Token">
              <input value={(config.auth_token as string) || ''} onChange={e => updateConfig('auth_token', e.target.value)} className="input-field" placeholder="Bearer eyJhbG..." type="password" />
            </Field>
          )}
          {config.auth_type === 'basic' && (
            <>
              <Field label={isKo ? '사용자명' : 'Username'}>
                <input value={(config.auth_user as string) || ''} onChange={e => updateConfig('auth_user', e.target.value)} className="input-field" />
              </Field>
              <Field label={isKo ? '비밀번호' : 'Password'}>
                <input value={(config.auth_pass as string) || ''} onChange={e => updateConfig('auth_pass', e.target.value)} className="input-field" type="password" />
              </Field>
            </>
          )}
          {config.auth_type === 'api_key' && (
            <>
              <Field label={isKo ? '헤더 이름' : 'Header Name'}>
                <input value={(config.auth_header as string) || 'X-API-Key'} onChange={e => updateConfig('auth_header', e.target.value)} className="input-field" />
              </Field>
              <Field label={isKo ? 'API 키 값' : 'API Key Value'}>
                <input value={(config.auth_key as string) || ''} onChange={e => updateConfig('auth_key', e.target.value)} className="input-field" type="password" />
              </Field>
            </>
          )}
          {config.auth_type === 'oauth2' && (
            <>
              <Field label="Token URL">
                <input value={(config.oauth_token_url as string) || ''} onChange={e => updateConfig('oauth_token_url', e.target.value)} className="input-field" placeholder="https://auth.example.com/token" />
              </Field>
              <Field label="Client ID">
                <input value={(config.oauth_client_id as string) || ''} onChange={e => updateConfig('oauth_client_id', e.target.value)} className="input-field" />
              </Field>
              <Field label="Client Secret">
                <input value={(config.oauth_client_secret as string) || ''} onChange={e => updateConfig('oauth_client_secret', e.target.value)} className="input-field" type="password" />
              </Field>
              <Field label="Scope">
                <input value={(config.oauth_scope as string) || ''} onChange={e => updateConfig('oauth_scope', e.target.value)} className="input-field" placeholder="read write" />
              </Field>
            </>
          )}
        </>
      )}

      {/* Response mapping */}
      <Field label={isKo ? '응답 매핑 (JSONPath)' : 'Response Mapping (JSONPath)'}>
        <input value={(config.response_path as string) || ''} onChange={e => updateConfig('response_path', e.target.value)} className="input-field" placeholder="$.data.results" />
      </Field>
    </>
  );
}

/* ============================================================
   n8n-style LLM Config
   ============================================================ */
function LlmConfig({ config, updateConfig, isKo }: ConfigProps) {
  return (
    <>
      <Field label="Provider">
        <select value={(config.provider as string) || 'openai'} onChange={e => updateConfig('provider', e.target.value)} className="input-field">
          <option value="openai">OpenAI</option>
          <option value="claude">Anthropic Claude</option>
          <option value="gemini">Google Gemini</option>
          <option value="ollama">Ollama (Local)</option>
        </select>
      </Field>
      <Field label={isKo ? '모델' : 'Model'}>
        <select value={(config.model as string) || 'gpt-4o-mini'} onChange={e => updateConfig('model', e.target.value)} className="input-field">
          <optgroup label="OpenAI">
            <option value="gpt-4o">GPT-4o</option>
            <option value="gpt-4o-mini">GPT-4o Mini</option>
            <option value="gpt-4-turbo">GPT-4 Turbo</option>
            <option value="o3-mini">o3-mini</option>
          </optgroup>
          <optgroup label="Anthropic">
            <option value="claude-sonnet-4-6">Claude Sonnet 4.6</option>
            <option value="claude-haiku-4-5-20251001">Claude Haiku 4.5</option>
            <option value="claude-opus-4-6">Claude Opus 4.6</option>
          </optgroup>
          <optgroup label="Google">
            <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
            <option value="gemini-2.5-pro">Gemini 2.5 Pro</option>
          </optgroup>
        </select>
      </Field>
      <Field label={isKo ? '시스템 프롬프트' : 'System Prompt'}>
        <textarea
          value={(config.system_prompt as string) || ''}
          onChange={e => updateConfig('system_prompt', e.target.value)}
          rows={2}
          className="input-field resize-none"
          placeholder={isKo ? '역할 및 컨텍스트를 지정하세요...' : 'Define role and context...'}
        />
      </Field>
      <Field label={isKo ? '사용자 프롬프트' : 'User Prompt'}>
        <textarea
          value={(config.prompt as string) || ''}
          onChange={e => updateConfig('prompt', e.target.value)}
          rows={3}
          className="input-field resize-none"
          placeholder={isKo ? '{{input}} 으로 이전 노드 데이터 참조' : 'Use {{input}} for previous node data'}
        />
      </Field>
      <Field label={`Temperature: ${(config.temperature as number) ?? 0.7}`}>
        <input
          type="range"
          min={0}
          max={2}
          step={0.1}
          value={(config.temperature as number) ?? 0.7}
          onChange={e => updateConfig('temperature', parseFloat(e.target.value))}
          className="w-full accent-sage"
        />
        <div className="flex justify-between text-[10px] text-muted -mt-1">
          <span>{isKo ? '정확' : 'Precise'}</span>
          <span>{isKo ? '창의적' : 'Creative'}</span>
        </div>
      </Field>
      <Field label={isKo ? '최대 토큰' : 'Max Tokens'}>
        <input
          type="number"
          min={1}
          max={128000}
          value={(config.max_tokens as number) || 4096}
          onChange={e => updateConfig('max_tokens', parseInt(e.target.value, 10) || 4096)}
          className="input-field"
        />
      </Field>
      <Field label={isKo ? '출력 형식' : 'Output Format'}>
        <select value={(config.output_format as string) || 'text'} onChange={e => updateConfig('output_format', e.target.value)} className="input-field">
          <option value="text">{isKo ? '텍스트' : 'Plain Text'}</option>
          <option value="json">JSON</option>
          <option value="markdown">Markdown</option>
        </select>
      </Field>
    </>
  );
}

/* ============================================================
   Notify Config — expanded channels (n8n: Slack/Email/Discord/Teams/SMS)
   ============================================================ */
function NotifyConfig({ config, updateConfig, isKo }: ConfigProps) {
  const channel = (config.channel as string) || 'slack';
  return (
    <>
      <Field label={isKo ? '채널' : 'Channel'}>
        <select value={channel} onChange={e => updateConfig('channel', e.target.value)} className="input-field">
          <option value="slack">Slack</option>
          <option value="email">Email</option>
          <option value="discord">Discord</option>
          <option value="teams">Microsoft Teams</option>
          <option value="sms">SMS</option>
          <option value="webhook">{isKo ? '커스텀 웹훅' : 'Custom Webhook'}</option>
          <option value="console">Console (Log)</option>
        </select>
      </Field>

      {channel === 'slack' && (
        <>
          <Field label={isKo ? '슬랙 채널/사용자' : 'Slack Channel/User'}>
            <input value={(config.slack_channel as string) || ''} onChange={e => updateConfig('slack_channel', e.target.value)} className="input-field" placeholder="#general or @username" />
          </Field>
          <Field label={isKo ? '웹훅 URL' : 'Webhook URL'}>
            <input value={(config.slack_webhook as string) || ''} onChange={e => updateConfig('slack_webhook', e.target.value)} className="input-field" placeholder="https://hooks.slack.com/..." type="password" />
          </Field>
        </>
      )}
      {channel === 'email' && (
        <>
          <Field label={isKo ? '받는 사람' : 'To'}>
            <input value={(config.email_to as string) || ''} onChange={e => updateConfig('email_to', e.target.value)} className="input-field" placeholder="user@example.com" />
          </Field>
          <Field label={isKo ? '제목' : 'Subject'}>
            <input value={(config.email_subject as string) || ''} onChange={e => updateConfig('email_subject', e.target.value)} className="input-field" placeholder={isKo ? '워크플로우 알림' : 'Workflow Notification'} />
          </Field>
        </>
      )}
      {channel === 'discord' && (
        <Field label="Discord Webhook URL">
          <input value={(config.discord_webhook as string) || ''} onChange={e => updateConfig('discord_webhook', e.target.value)} className="input-field" placeholder="https://discord.com/api/webhooks/..." type="password" />
        </Field>
      )}
      {channel === 'teams' && (
        <Field label="Teams Webhook URL">
          <input value={(config.teams_webhook as string) || ''} onChange={e => updateConfig('teams_webhook', e.target.value)} className="input-field" placeholder="https://outlook.office.com/webhook/..." type="password" />
        </Field>
      )}
      {channel === 'sms' && (
        <Field label={isKo ? '전화번호' : 'Phone Number'}>
          <input value={(config.sms_to as string) || ''} onChange={e => updateConfig('sms_to', e.target.value)} className="input-field" placeholder="+821012345678" />
        </Field>
      )}
      {channel === 'webhook' && (
        <>
          <Field label={isKo ? '웹훅 URL' : 'Webhook URL'}>
            <input value={(config.webhook_url as string) || ''} onChange={e => updateConfig('webhook_url', e.target.value)} className="input-field" placeholder="https://..." />
          </Field>
          <Field label={isKo ? 'HTTP 메서드' : 'Method'}>
            <select value={(config.webhook_method as string) || 'POST'} onChange={e => updateConfig('webhook_method', e.target.value)} className="input-field">
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
            </select>
          </Field>
        </>
      )}

      <Field label={isKo ? '메시지' : 'Message'}>
        <textarea
          value={(config.message as string) || ''}
          onChange={e => updateConfig('message', e.target.value)}
          rows={3}
          className="input-field resize-none"
          placeholder={isKo ? '{{result}} 로 이전 노드 결과 참조' : 'Use {{result}} for previous node output'}
        />
      </Field>
    </>
  );
}

/* ============================================================
   DB Config — enhanced
   ============================================================ */
function DbConfig({ config, updateConfig, isKo }: ConfigProps) {
  return (
    <>
      <Field label={isKo ? '데이터베이스 유형' : 'Database Type'}>
        <select value={(config.db_type as string) || 'postgresql'} onChange={e => updateConfig('db_type', e.target.value)} className="input-field">
          <option value="postgresql">PostgreSQL</option>
          <option value="mysql">MySQL</option>
          <option value="mongodb">MongoDB</option>
          <option value="dynamodb">DynamoDB</option>
          <option value="sqlite">SQLite</option>
          <option value="redis">Redis</option>
        </select>
      </Field>
      <Field label={isKo ? '연결 문자열' : 'Connection String'}>
        <input value={(config.connection as string) || ''} onChange={e => updateConfig('connection', e.target.value)} className="input-field" placeholder="postgresql://user:pass@host:5432/db" type="password" />
      </Field>
      <Field label={isKo ? '작업' : 'Operation'}>
        <select value={(config.operation as string) || 'query'} onChange={e => updateConfig('operation', e.target.value)} className="input-field">
          <option value="query">{isKo ? '조회 (SELECT)' : 'Query (SELECT)'}</option>
          <option value="insert">{isKo ? '삽입 (INSERT)' : 'Insert (INSERT)'}</option>
          <option value="update">{isKo ? '수정 (UPDATE)' : 'Update (UPDATE)'}</option>
          <option value="delete">{isKo ? '삭제 (DELETE)' : 'Delete (DELETE)'}</option>
          <option value="upsert">Upsert</option>
        </select>
      </Field>
      <Field label={isKo ? '테이블' : 'Table'}>
        <input value={(config.table as string) || ''} onChange={e => updateConfig('table', e.target.value)} className="input-field" placeholder="users" />
      </Field>
      <Field label={isKo ? '쿼리 / 필터' : 'Query / Filter'}>
        <textarea
          value={(config.query as string) || ''}
          onChange={e => updateConfig('query', e.target.value)}
          rows={3}
          className="input-field font-mono !text-xs resize-none"
          placeholder="SELECT * FROM users WHERE active = true"
          spellCheck={false}
        />
      </Field>
    </>
  );
}

/* ============================================================
   Decision Config — n8n-style visual condition builder
   ============================================================ */
function DecisionConfig({ config, updateConfig, isKo }: ConfigProps) {
  const operators = ['==', '!=', '>', '<', '>=', '<=', 'contains', 'startsWith', 'endsWith', 'isEmpty', 'isNotEmpty'];

  return (
    <>
      <Field label={isKo ? '조건 표현식' : 'Condition Expression'}>
        <input
          value={(config.condition as string) || ''}
          onChange={e => updateConfig('condition', e.target.value)}
          className="input-field"
          placeholder="score >= 70"
        />
      </Field>

      {/* Quick operator buttons */}
      <div>
        <span className="text-[10px] font-bold tracking-wider text-muted block mb-1.5">
          {isKo ? '연산자 빠른 삽입' : 'Quick Insert Operators'}
        </span>
        <div className="flex flex-wrap gap-1">
          {operators.map(op => (
            <button
              key={op}
              onClick={() => {
                const current = (config.condition as string) || '';
                updateConfig('condition', current + (current ? ` ${op} ` : op));
              }}
              className="px-2 py-1 text-[10px] font-mono bg-cream rounded text-secondary hover:bg-border hover:text-primary"
            >
              {op}
            </button>
          ))}
        </div>
      </div>

      <Field label={isKo ? 'True → 노드 ID' : 'True → Node ID'}>
        <input value={(config.on_true as string) || ''} onChange={e => updateConfig('on_true', e.target.value)} className="input-field" placeholder="node_pass" />
      </Field>
      <Field label={isKo ? 'False → 노드 ID' : 'False → Node ID'}>
        <input value={(config.on_false as string) || ''} onChange={e => updateConfig('on_false', e.target.value)} className="input-field" placeholder="node_fail" />
      </Field>
    </>
  );
}

/* ============================================================
   Shared Components
   ============================================================ */
interface KV { key: string; value: string }

interface ConfigProps {
  config: Record<string, unknown>;
  updateConfig: (key: string, value: unknown) => void;
  isKo: boolean;
}

function KVEditor({ items, field, addKV, updateKV, removeKV, isKo }: {
  items: KV[];
  field: 'headers' | 'params';
  addKV: (f: 'headers' | 'params') => void;
  updateKV: (f: 'headers' | 'params', i: number, k: string, v: string) => void;
  removeKV: (f: 'headers' | 'params', i: number) => void;
  isKo: boolean;
}) {
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex gap-1.5 items-center">
          <input
            value={item.key}
            onChange={e => updateKV(field, i, e.target.value, item.value)}
            className="flex-1 px-2 py-1.5 text-[11px] bg-cream rounded outline-none"
            placeholder="Key"
          />
          <input
            value={item.value}
            onChange={e => updateKV(field, i, item.key, e.target.value)}
            className="flex-1 px-2 py-1.5 text-[11px] bg-cream rounded outline-none"
            placeholder="Value"
          />
          <button onClick={() => removeKV(field, i)} className="text-muted hover:text-error-red text-xs shrink-0">&#10005;</button>
        </div>
      ))}
      <button
        onClick={() => addKV(field)}
        className="w-full py-1.5 text-[11px] font-medium text-sage bg-sage/5 rounded hover:bg-sage/10"
      >
        + {isKo ? '추가' : 'Add'}
      </button>
    </div>
  );
}

interface RetryConfig {
  max_attempts: number;
  backoff: string;
  delay_ms: number;
}

function RetryFields({ retry, update, isKo }: { retry: RetryConfig; update: (key: string, value: unknown) => void; isKo: boolean }) {
  return (
    <div className="flex gap-2">
      <Field label={isKo ? '최대 횟수' : 'Max'}>
        <input
          type="number" min={1} max={10}
          value={retry.max_attempts}
          onChange={e => update('retry', { ...retry, max_attempts: Math.max(1, Math.min(10, parseInt(e.target.value, 10) || 1)) })}
          className="input-field"
        />
      </Field>
      <Field label={isKo ? '백오프' : 'Backoff'}>
        <select value={retry.backoff} onChange={e => update('retry', { ...retry, backoff: e.target.value })} className="input-field">
          <option value="linear">Linear</option>
          <option value="exponential">Exponential</option>
        </select>
      </Field>
      <Field label={isKo ? '지연(ms)' : 'Delay'}>
        <input
          type="number" min={100} max={60000}
          value={retry.delay_ms}
          onChange={e => update('retry', { ...retry, delay_ms: Math.max(100, Math.min(60000, parseInt(e.target.value, 10) || 1000)) })}
          className="input-field"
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
