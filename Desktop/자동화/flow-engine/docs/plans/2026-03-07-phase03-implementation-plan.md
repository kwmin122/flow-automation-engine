# PHASE 03: API 확장 + 안정성 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Retry 로직, 추가 Task 핸들러(LLM/DB), 멀티테넌트, 인증, 스케줄러, 알림 채널 확장을 구현하여 Flow Engine을 SaaS 수준으로 올린다.

**Architecture:** 횡단 관심사(미들웨어)를 순차로 먼저 깐 후, 독립 기능(Retry, 핸들러, 스케줄러)은 병렬 서브에이전트로 처리한다. 모든 기능은 TDD로 테스트 먼저 작성.

**Tech Stack:** TypeScript, Express, Jest, node-cron

---

## Task 1: 멀티테넌트 미들웨어

**Files:**
- Create: `src/server/middleware/tenant.ts`
- Modify: `src/types.ts`
- Modify: `src/state/memory-store.ts`
- Modify: `src/server/app.ts`
- Create: `tests/server/middleware.test.ts`

**Step 1: types.ts에 tenant_id 추가**

`src/types.ts`의 WorkflowDefinition에 필드 추가:

```typescript
export interface WorkflowDefinition {
  id: string;
  name: string;
  version: number;
  description?: string;
  tenant_id?: string;  // ← 추가
  trigger: TriggerDefinition;
  variables?: Record<string, any>;
  nodes: NodeDefinition[];
}
```

Execution에도 추가:

```typescript
export interface Execution {
  id: string;
  flow_id: string;
  tenant_id?: string;  // ← 추가
  status: ExecutionStatus;
  // ... 나머지 동일
}
```

Express Request 타입 확장 (types.ts 하단에 추가):

```typescript
declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
    }
  }
}
```

**Step 2: 테넌트 미들웨어 작성**

`src/server/middleware/tenant.ts`:

```typescript
import { Request, Response, NextFunction } from 'express';

export function tenantMiddleware(req: Request, res: Response, next: NextFunction): void {
  const tenantId = req.headers['x-tenant-id'] as string | undefined;
  req.tenantId = tenantId || 'default';
  next();
}
```

**Step 3: MemoryStore에 tenant 필터 추가**

`src/state/memory-store.ts`의 listWorkflows와 listExecutions에 tenantId 파라미터 추가:

```typescript
async listWorkflows(tenantId?: string): Promise<WorkflowDefinition[]> {
  const all = Array.from(this.workflows.values());
  if (tenantId) return all.filter(w => w.tenant_id === tenantId);
  return all;
}

async listExecutions(flowId?: string, tenantId?: string): Promise<Execution[]> {
  let all = Array.from(this.executions.values());
  if (tenantId) all = all.filter(e => e.tenant_id === tenantId);
  if (flowId) all = all.filter(e => e.flow_id === flowId);
  return all;
}
```

StateStore 인터페이스도 업데이트:

```typescript
export interface StateStore {
  // ...
  listWorkflows(tenantId?: string): Promise<WorkflowDefinition[]>;
  listExecutions(flowId?: string, tenantId?: string): Promise<Execution[]>;
  // ...
}
```

**Step 4: app.ts에 미들웨어 적용**

워크플로우 저장 시 tenant_id 자동 설정, 조회 시 필터링:

```typescript
import { tenantMiddleware } from './middleware/tenant';

// 웹훅 이외 경로에 미들웨어 적용
app.use('/flows', tenantMiddleware);
app.use('/executions', tenantMiddleware);
app.use('/schedules', tenantMiddleware);

// POST /flows 에서 tenant_id 자동 주입
app.post('/flows', async (req, res) => {
  const workflow = req.body as WorkflowDefinition;
  workflow.tenant_id = req.tenantId;
  // ... 기존 로직
});

// GET /flows 에서 tenant_id 필터링
app.get('/flows', async (req, res) => {
  const flows = await store.listWorkflows(req.tenantId);
  res.json({ data: flows, total: flows.length });
});
```

**Step 5: 테스트 작성**

`tests/server/middleware.test.ts`:

```typescript
import { tenantMiddleware } from '../../src/server/middleware/tenant';

describe('tenantMiddleware', () => {
  it('X-Tenant-Id 헤더에서 tenantId 추출', () => {
    const req = { headers: { 'x-tenant-id': 'tenant_abc' } } as any;
    const res = {} as any;
    const next = jest.fn();
    tenantMiddleware(req, res, next);
    expect(req.tenantId).toBe('tenant_abc');
    expect(next).toHaveBeenCalled();
  });

  it('헤더 없으면 default 사용', () => {
    const req = { headers: {} } as any;
    const res = {} as any;
    const next = jest.fn();
    tenantMiddleware(req, res, next);
    expect(req.tenantId).toBe('default');
    expect(next).toHaveBeenCalled();
  });
});
```

MemoryStore tenant 필터 테스트 (`tests/state/memory-store.test.ts`에 추가):

```typescript
it('워크플로우 tenant 필터링', async () => {
  await store.saveWorkflow({ ...baseWorkflow, id: 'wf1', tenant_id: 'a' } as any);
  await store.saveWorkflow({ ...baseWorkflow, id: 'wf2', tenant_id: 'b' } as any);
  const result = await store.listWorkflows('a');
  expect(result).toHaveLength(1);
  expect(result[0].id).toBe('wf1');
});
```

**Step 6: 테스트 실행**

Run: `npx jest tests/server/middleware.test.ts tests/state/memory-store.test.ts --verbose`
Expected: ALL PASS

**Step 7: 커밋**

```bash
git add src/types.ts src/server/middleware/tenant.ts src/state/memory-store.ts src/server/app.ts tests/server/middleware.test.ts tests/state/memory-store.test.ts
git commit -m "feat: 멀티테넌트 미들웨어 + StateStore tenant 필터링"
```

---

## Task 2: 인증 미들웨어

**Files:**
- Create: `src/server/middleware/auth.ts`
- Modify: `src/server/app.ts`
- Modify: `tests/server/middleware.test.ts`

**Step 1: 인증 미들웨어 작성**

`src/server/middleware/auth.ts`:

```typescript
import { Request, Response, NextFunction } from 'express';

const API_KEYS = new Map<string, string>([
  ['test-api-key-1', 'tenant_abc'],
  ['test-api-key-2', 'tenant_xyz'],
]);

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  // 개발 모드: 인증 우회
  if (process.env.AUTH_DISABLED === 'true') {
    next();
    return;
  }

  // API Key 인증
  const apiKey = req.headers['x-api-key'] as string | undefined;
  if (apiKey) {
    const tenantId = API_KEYS.get(apiKey);
    if (tenantId) {
      req.tenantId = tenantId;
      next();
      return;
    }
    res.status(401).json({ error: 'Invalid API key' });
    return;
  }

  // Bearer Token 인증
  const authHeader = req.headers['authorization'] as string | undefined;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      // 로컬: 간단한 base64 JSON 디코딩 (JWT payload 부분)
      const payload = JSON.parse(Buffer.from(token.split('.')[1] || token, 'base64').toString());
      req.tenantId = payload.tenant_id || 'default';
      next();
      return;
    } catch {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
  }

  res.status(401).json({ error: 'Authentication required' });
}

export function registerApiKey(key: string, tenantId: string): void {
  API_KEYS.set(key, tenantId);
}
```

**Step 2: app.ts에 인증 미들웨어 적용**

```typescript
import { authMiddleware } from './middleware/auth';

// 인증 → 테넌트 순서 (API Key 인증 시 tenantId도 설정됨)
// 웹훅과 health는 인증 제외
app.use('/flows', authMiddleware, tenantMiddleware);
app.use('/executions', authMiddleware, tenantMiddleware);
app.use('/schedules', authMiddleware, tenantMiddleware);

// health 엔드포인트 (인증 불필요)
app.get('/health', (_req, res) => res.json({ status: 'ok' }));
```

**Step 3: 테스트 작성**

`tests/server/middleware.test.ts`에 추가:

```typescript
import { authMiddleware, registerApiKey } from '../../src/server/middleware/auth';

describe('authMiddleware', () => {
  it('유효한 API Key → 통과 + tenantId 설정', () => {
    registerApiKey('my-key', 'tenant_test');
    const req = { headers: { 'x-api-key': 'my-key' } } as any;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    const next = jest.fn();
    authMiddleware(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(req.tenantId).toBe('tenant_test');
  });

  it('잘못된 API Key → 401', () => {
    const req = { headers: { 'x-api-key': 'wrong' } } as any;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    const next = jest.fn();
    authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('인증 헤더 없으면 → 401', () => {
    const req = { headers: {} } as any;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    const next = jest.fn();
    authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('AUTH_DISABLED=true → 인증 우회', () => {
    process.env.AUTH_DISABLED = 'true';
    const req = { headers: {} } as any;
    const res = {} as any;
    const next = jest.fn();
    authMiddleware(req, res, next);
    expect(next).toHaveBeenCalled();
    delete process.env.AUTH_DISABLED;
  });
});
```

**Step 4: 테스트 실행**

Run: `npx jest tests/server/middleware.test.ts --verbose`
Expected: ALL PASS

**Step 5: 커밋**

```bash
git add src/server/middleware/auth.ts src/server/app.ts tests/server/middleware.test.ts
git commit -m "feat: 인증 미들웨어 (API Key + Bearer Token + AUTH_DISABLED)"
```

---

## Task 3: Retry 로직

**Files:**
- Modify: `src/core/executor.ts`
- Create: `tests/core/executor-retry.test.ts`

**Step 1: 테스트 작성**

`tests/core/executor-retry.test.ts`:

```typescript
import { FlowExecutor } from '../../src/core/executor';
import { MemoryStore } from '../../src/state/memory-store';
import { FlowDAG, TaskHandler, ExecutionContext } from '../../src/types';

describe('FlowExecutor Retry', () => {
  let store: MemoryStore;

  beforeEach(() => { store = new MemoryStore(); });

  it('retry 2회 실패 후 3회차 성공', async () => {
    let callCount = 0;
    const flaky: TaskHandler = {
      execute: async () => {
        callCount++;
        if (callCount < 3) throw new Error('transient');
        return { ok: true };
      },
    };

    const dag: FlowDAG = {
      id: 'retry-test', name: 'Retry Test',
      trigger: { type: 'manual', config: {} },
      variables: {},
      startNodeId: 'n1',
      nodes: new Map([['n1', {
        id: 'n1', type: 'task' as const, name: 'Flaky', task_type: 'api_call' as const,
        config: {}, next: null,
        retry: { max_attempts: 3, backoff: 'linear' as const, delay_ms: 10 },
      }]]),
      edges: [],
    };

    const execId = await new FlowExecutor(store, { api_call: flaky }).execute(dag, {});
    const exec = await store.getExecution(execId);
    expect(exec!.status).toBe('COMPLETED');
    expect(callCount).toBe(3);
    expect(exec!.node_states['n1'].retry_count).toBe(2);
  });

  it('retry 모두 실패 → FAILED', async () => {
    const alwaysFail: TaskHandler = {
      execute: async () => { throw new Error('permanent'); },
    };

    const dag: FlowDAG = {
      id: 'retry-fail', name: 'Retry Fail',
      trigger: { type: 'manual', config: {} },
      variables: {},
      startNodeId: 'n1',
      nodes: new Map([['n1', {
        id: 'n1', type: 'task' as const, name: 'Fail', task_type: 'api_call' as const,
        config: {}, next: null,
        retry: { max_attempts: 2, backoff: 'exponential' as const, delay_ms: 10 },
      }]]),
      edges: [],
    };

    const execId = await new FlowExecutor(store, { api_call: alwaysFail }).execute(dag, {});
    const exec = await store.getExecution(execId);
    expect(exec!.status).toBe('FAILED');
  });

  it('retry 실패 후 on_error 분기', async () => {
    const fail: TaskHandler = {
      execute: async (config) => {
        if (config.should_fail) throw new Error('fail');
        return { handled: true };
      },
    };

    const dag: FlowDAG = {
      id: 'retry-onerror', name: 'Retry OnError',
      trigger: { type: 'manual', config: {} },
      variables: {},
      startNodeId: 'n1',
      nodes: new Map([
        ['n1', {
          id: 'n1', type: 'task' as const, name: 'Fail', task_type: 'api_call' as const,
          config: { should_fail: true }, next: null, on_error: 'n_err',
          retry: { max_attempts: 1, backoff: 'linear' as const, delay_ms: 10 },
        }],
        ['n_err', {
          id: 'n_err', type: 'task' as const, name: 'Error Handler', task_type: 'api_call' as const,
          config: { should_fail: false }, next: null,
        }],
      ]),
      edges: [],
    };

    const execId = await new FlowExecutor(store, { api_call: fail }).execute(dag, {});
    const exec = await store.getExecution(execId);
    expect(exec!.status).toBe('COMPLETED');
    expect(exec!.node_states['n_err'].status).toBe('COMPLETED');
  });
});
```

**Step 2: Executor에 retry 로직 구현**

`src/core/executor.ts`의 `runFrom` 메서드 내 try/catch를 수정. 노드 실행 부분을 `executeWithRetry` 헬퍼로 감싼다:

```typescript
private async executeWithRetry(
  node: NodeDefinition,
  handler: TaskHandler,
  resolvedConfig: Record<string, any>,
  context: ExecutionContext,
): Promise<{ result: any; retryCount: number }> {
  const retry = node.retry;
  const maxAttempts = retry ? retry.max_attempts : 1;
  const MAX_DELAY = 30000;
  let lastError: Error = new Error('unknown');

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const result = await handler.execute(resolvedConfig, context);
      return { result, retryCount: attempt - 1 };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (attempt < maxAttempts && retry) {
        const delay = retry.backoff === 'exponential'
          ? Math.min(retry.delay_ms * Math.pow(2, attempt - 1), MAX_DELAY)
          : Math.min(retry.delay_ms * attempt, MAX_DELAY);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}
```

`runFrom`의 task 실행 부분을 변경:

```typescript
if (node.type === 'task') {
  const resolvedConfig = this.variableResolver.resolveObject(node.config, { ... });
  const handler = this.handlers[node.task_type || ''] || this.handlers['default'];
  if (!handler) throw new Error(`No handler for task type: ${node.task_type}`);
  const { result: taskResult, retryCount } = await this.executeWithRetry(node, handler, resolvedConfig, context);
  result = taskResult;
  // retryCount를 NodeState에 반영
  await this.store.updateNodeState(executionId, currentNodeId, {
    node_id: currentNodeId,
    status: 'COMPLETED',
    completed_at: new Date().toISOString(),
    result,
    retry_count: retryCount,
  });
  nextNodeId = node.next;
  // 아래 중복 updateNodeState 스킵을 위한 플래그
  skipNodeComplete = true;
}
```

**Step 3: 테스트 실행**

Run: `npx jest tests/core/executor-retry.test.ts --verbose`
Expected: ALL PASS

**Step 4: 전체 테스트**

Run: `npx jest --verbose`
Expected: 기존 54 + 신규 3 = 57+ tests PASS

**Step 5: 커밋**

```bash
git add src/core/executor.ts tests/core/executor-retry.test.ts
git commit -m "feat: Executor retry 로직 (linear/exponential backoff)"
```

---

## Task 4: LLM 핸들러

**Files:**
- Create: `src/tasks/llm.ts`
- Modify: `src/tasks/task-runner.ts`
- Create: `tests/tasks/llm.test.ts`

**Step 1: 테스트 작성**

`tests/tasks/llm.test.ts`:

```typescript
import { LlmHandler } from '../../src/tasks/llm';

const ctx = { execution_id: 'e1', trigger: {}, variables: {}, node_outputs: {} };

describe('LlmHandler', () => {
  it('mock_output → 즉시 반환', async () => {
    const handler = new LlmHandler();
    const result = await handler.execute({
      provider: 'openai', model: 'gpt-4o-mini',
      prompt: 'test', mock_output: { analysis: 'mocked' },
    }, ctx);
    expect(result).toEqual({ analysis: 'mocked' });
  });

  it('API 키 없으면 에러', async () => {
    const handler = new LlmHandler();
    await expect(handler.execute({
      provider: 'openai', model: 'gpt-4o-mini', prompt: 'test',
    }, ctx)).rejects.toThrow('API key not configured');
  });

  it('지원하지 않는 provider → 에러', async () => {
    const handler = new LlmHandler();
    await expect(handler.execute({
      provider: 'unknown', prompt: 'test',
    }, ctx)).rejects.toThrow('Unsupported LLM provider');
  });
});
```

**Step 2: 구현**

`src/tasks/llm.ts`:

```typescript
import { TaskHandler, ExecutionContext } from '../types';

export class LlmHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    if (config.mock_output !== undefined) return config.mock_output;

    const provider = config.provider || 'openai';

    if (provider === 'openai') return this.callOpenAI(config);
    if (provider === 'claude') return this.callClaude(config);
    throw new Error(`Unsupported LLM provider: ${provider}`);
  }

  private async callOpenAI(config: Record<string, any>): Promise<any> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('API key not configured: OPENAI_API_KEY');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: config.model || 'gpt-4o-mini',
        messages: [
          ...(config.system ? [{ role: 'system', content: config.system }] : []),
          { role: 'user', content: config.prompt },
        ],
        temperature: config.temperature ?? 0.7,
        max_tokens: config.max_tokens ?? 1000,
      }),
    });

    const data = await response.json();
    return { content: data.choices?.[0]?.message?.content, usage: data.usage };
  }

  private async callClaude(config: Record<string, any>): Promise<any> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('API key not configured: ANTHROPIC_API_KEY');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.model || 'claude-sonnet-4-5-20250929',
        max_tokens: config.max_tokens ?? 1000,
        system: config.system,
        messages: [{ role: 'user', content: config.prompt }],
      }),
    });

    const data = await response.json();
    return { content: data.content?.[0]?.text, usage: data.usage };
  }
}
```

**Step 3: TaskRunner에 등록**

`src/tasks/task-runner.ts` constructor에 추가:

```typescript
import { LlmHandler } from './llm';
// constructor 내부:
this.handlers.set('llm', new LlmHandler());
```

**Step 4: 테스트 실행**

Run: `npx jest tests/tasks/llm.test.ts --verbose`
Expected: ALL PASS

**Step 5: 커밋**

```bash
git add src/tasks/llm.ts src/tasks/task-runner.ts tests/tasks/llm.test.ts
git commit -m "feat: LLM 핸들러 (OpenAI + Claude, mock_output 지원)"
```

---

## Task 5: DB Operation 핸들러

**Files:**
- Create: `src/tasks/db-operation.ts`
- Modify: `src/tasks/task-runner.ts`
- Create: `tests/tasks/db-operation.test.ts`

**Step 1: 테스트 작성**

`tests/tasks/db-operation.test.ts`:

```typescript
import { DbOperationHandler } from '../../src/tasks/db-operation';

const ctx = { execution_id: 'e1', trigger: {}, variables: {}, node_outputs: {} };

describe('DbOperationHandler', () => {
  let handler: DbOperationHandler;
  beforeEach(() => { handler = new DbOperationHandler(); });

  it('mock_output → 즉시 반환', async () => {
    const result = await handler.execute({
      operation: 'get', table: 'users', key: { id: '1' },
      mock_output: { name: 'Kim' },
    }, ctx);
    expect(result).toEqual({ name: 'Kim' });
  });

  it('put → get 라운드트립', async () => {
    await handler.execute({
      operation: 'put', table: 'users',
      item: { id: 'u1', name: 'Park' },
    }, ctx);

    const result = await handler.execute({
      operation: 'get', table: 'users', key: { id: 'u1' },
    }, ctx);
    expect(result.name).toBe('Park');
  });

  it('query 조건 필터', async () => {
    await handler.execute({ operation: 'put', table: 'emp', item: { id: '1', dept: 'eng', name: 'A' } }, ctx);
    await handler.execute({ operation: 'put', table: 'emp', item: { id: '2', dept: 'sales', name: 'B' } }, ctx);
    await handler.execute({ operation: 'put', table: 'emp', item: { id: '3', dept: 'eng', name: 'C' } }, ctx);

    const result = await handler.execute({
      operation: 'query', table: 'emp',
      condition: { field: 'dept', value: 'eng' },
    }, ctx);
    expect(result).toHaveLength(2);
  });

  it('delete 동작', async () => {
    await handler.execute({ operation: 'put', table: 'tmp', item: { id: 'x', v: 1 } }, ctx);
    await handler.execute({ operation: 'delete', table: 'tmp', key: { id: 'x' } }, ctx);
    const result = await handler.execute({ operation: 'get', table: 'tmp', key: { id: 'x' } }, ctx);
    expect(result).toBeNull();
  });
});
```

**Step 2: 구현**

`src/tasks/db-operation.ts`:

```typescript
import { TaskHandler, ExecutionContext } from '../types';

// 로컬 인메모리 DB (테이블 → id → item)
const localDb = new Map<string, Map<string, any>>();

function getTable(name: string): Map<string, any> {
  if (!localDb.has(name)) localDb.set(name, new Map());
  return localDb.get(name)!;
}

export class DbOperationHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    if (config.mock_output !== undefined) return config.mock_output;

    const table = getTable(config.table);

    switch (config.operation) {
      case 'put': {
        const item = config.item;
        table.set(item.id, structuredClone(item));
        return { success: true, id: item.id };
      }
      case 'get': {
        const item = table.get(config.key.id);
        return item ? structuredClone(item) : null;
      }
      case 'query': {
        const { field, value } = config.condition;
        const results = Array.from(table.values()).filter(item => item[field] === value);
        return results.map(r => structuredClone(r));
      }
      case 'update': {
        const existing = table.get(config.key.id);
        if (!existing) return null;
        const updated = { ...existing, ...config.updates };
        table.set(config.key.id, updated);
        return structuredClone(updated);
      }
      case 'delete': {
        table.delete(config.key.id);
        return { success: true };
      }
      default:
        throw new Error(`Unknown DB operation: ${config.operation}`);
    }
  }
}
```

**Step 3: TaskRunner에 등록**

`src/tasks/task-runner.ts` constructor에 추가:

```typescript
import { DbOperationHandler } from './db-operation';
// constructor 내부:
this.handlers.set('db_operation', new DbOperationHandler());
```

**Step 4: 테스트 실행**

Run: `npx jest tests/tasks/db-operation.test.ts --verbose`
Expected: ALL PASS

**Step 5: 커밋**

```bash
git add src/tasks/db-operation.ts src/tasks/task-runner.ts tests/tasks/db-operation.test.ts
git commit -m "feat: DB Operation 핸들러 (in-memory CRUD, mock_output 지원)"
```

---

## Task 6: 스케줄러

**Files:**
- Create: `src/scheduler/flow-scheduler.ts`
- Modify: `src/server/app.ts`
- Create: `tests/scheduler/flow-scheduler.test.ts`

**Step 1: node-cron 설치**

```bash
npm install node-cron
npm install -D @types/node-cron
```

**Step 2: 테스트 작성**

`tests/scheduler/flow-scheduler.test.ts`:

```typescript
import { FlowScheduler, Schedule } from '../../src/scheduler/flow-scheduler';

describe('FlowScheduler', () => {
  let scheduler: FlowScheduler;
  const mockExecute = jest.fn().mockResolvedValue('exec_123');

  beforeEach(() => {
    scheduler = new FlowScheduler(mockExecute);
    jest.clearAllMocks();
  });

  afterEach(() => { scheduler.stopAll(); });

  it('스케줄 생성', () => {
    const id = scheduler.createSchedule('wf1', '0 9 * * *');
    expect(id).toMatch(/^sch_/);
    const schedules = scheduler.listSchedules();
    expect(schedules).toHaveLength(1);
    expect(schedules[0].flow_id).toBe('wf1');
    expect(schedules[0].cron).toBe('0 9 * * *');
    expect(schedules[0].enabled).toBe(true);
  });

  it('스케줄 삭제', () => {
    const id = scheduler.createSchedule('wf1', '0 9 * * *');
    scheduler.removeSchedule(id);
    expect(scheduler.listSchedules()).toHaveLength(0);
  });

  it('잘못된 cron → 에러', () => {
    expect(() => scheduler.createSchedule('wf1', 'bad cron')).toThrow();
  });

  it('스케줄 조회', () => {
    scheduler.createSchedule('wf1', '0 9 * * *');
    scheduler.createSchedule('wf2', '*/5 * * * *');
    expect(scheduler.listSchedules()).toHaveLength(2);
  });
});
```

**Step 3: 구현**

`src/scheduler/flow-scheduler.ts`:

```typescript
import cron from 'node-cron';

export interface Schedule {
  id: string;
  flow_id: string;
  cron: string;
  enabled: boolean;
  last_run?: string;
  next_run?: string;
}

type ExecuteFn = (flowId: string, triggerData: Record<string, any>) => Promise<string>;

export class FlowScheduler {
  private schedules = new Map<string, Schedule>();
  private tasks = new Map<string, cron.ScheduledTask>();

  constructor(private executeFn: ExecuteFn) {}

  createSchedule(flowId: string, cronExpression: string): string {
    if (!cron.validate(cronExpression)) {
      throw new Error(`Invalid cron expression: ${cronExpression}`);
    }

    const id = `sch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const schedule: Schedule = {
      id,
      flow_id: flowId,
      cron: cronExpression,
      enabled: true,
    };

    const task = cron.schedule(cronExpression, async () => {
      schedule.last_run = new Date().toISOString();
      try {
        await this.executeFn(flowId, {
          trigger_type: 'schedule',
          scheduled_at: schedule.last_run,
          schedule_id: id,
        });
      } catch (error) {
        console.error(`[SCHEDULER] Failed to execute ${flowId}:`, error);
      }
    });

    this.schedules.set(id, schedule);
    this.tasks.set(id, task);
    return id;
  }

  removeSchedule(id: string): void {
    const task = this.tasks.get(id);
    if (task) task.stop();
    this.tasks.delete(id);
    this.schedules.delete(id);
  }

  listSchedules(): Schedule[] {
    return Array.from(this.schedules.values());
  }

  getSchedule(id: string): Schedule | undefined {
    return this.schedules.get(id);
  }

  stopAll(): void {
    for (const task of this.tasks.values()) task.stop();
    this.tasks.clear();
    this.schedules.clear();
  }
}
```

**Step 4: app.ts에 스케줄 엔드포인트 추가**

```typescript
import { FlowScheduler } from '../scheduler/flow-scheduler';

// createApp 내부에서 scheduler 생성
const scheduler = new FlowScheduler(async (flowId, triggerData) => {
  const workflow = await store.getWorkflow(flowId);
  if (!workflow) throw new Error(`Workflow not found: ${flowId}`);
  const dag = parser.parse(workflow);
  return executor.execute(dag, triggerData);
});

// REST API
app.post('/schedules', async (req, res) => {
  try {
    const { flow_id, cron: cronExpr } = req.body;
    const id = scheduler.createSchedule(flow_id, cronExpr);
    res.status(201).json({ id, status: 'created' });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unknown error';
    res.status(400).json({ error: msg });
  }
});

app.get('/schedules', async (_req, res) => {
  res.json({ data: scheduler.listSchedules() });
});

app.delete('/schedules/:id', async (req, res) => {
  scheduler.removeSchedule(req.params.id as string);
  res.json({ status: 'deleted' });
});
```

**Step 5: 테스트 실행**

Run: `npx jest tests/scheduler/flow-scheduler.test.ts --verbose`
Expected: ALL PASS

**Step 6: 커밋**

```bash
git add src/scheduler/flow-scheduler.ts src/server/app.ts tests/scheduler/flow-scheduler.test.ts package.json package-lock.json
git commit -m "feat: 스케줄러 (node-cron 기반 cron 트리거 + REST API)"
```

---

## Task 7: 알림 채널 확장

**Files:**
- Create: `src/tasks/adapters/console-adapter.ts`
- Create: `src/tasks/adapters/slack-adapter.ts`
- Create: `src/tasks/adapters/email-adapter.ts`
- Modify: `src/tasks/notify.ts`
- Create: `tests/tasks/notify-adapters.test.ts`

**Step 1: 어댑터 인터페이스 및 구현**

`src/tasks/adapters/console-adapter.ts`:

```typescript
export interface NotifyAdapter {
  send(to: string, message: string, config: Record<string, any>): Promise<{ status: string }>;
}

export class ConsoleAdapter implements NotifyAdapter {
  async send(to: string, message: string, config: Record<string, any>): Promise<{ status: string }> {
    console.log(`[NOTIFY:console] to=${to} | ${message}`);
    return { status: 'sent_local' };
  }
}
```

`src/tasks/adapters/slack-adapter.ts`:

```typescript
import { NotifyAdapter } from './console-adapter';

export class SlackAdapter implements NotifyAdapter {
  async send(to: string, message: string, config: Record<string, any>): Promise<{ status: string }> {
    const webhookUrl = process.env.SLACK_WEBHOOK_URL;
    if (!webhookUrl) {
      console.log(`[NOTIFY:slack:mock] to=${to} | ${message}`);
      return { status: 'mock_sent' };
    }

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: message, channel: to }),
    });

    return { status: response.ok ? 'sent' : 'failed' };
  }
}
```

`src/tasks/adapters/email-adapter.ts`:

```typescript
import { NotifyAdapter } from './console-adapter';

export class EmailAdapter implements NotifyAdapter {
  async send(to: string, message: string, config: Record<string, any>): Promise<{ status: string }> {
    const apiKey = process.env.EMAIL_API_KEY;
    if (!apiKey) {
      console.log(`[NOTIFY:email:mock] to=${to} | ${message}`);
      return { status: 'mock_sent' };
    }

    // Resend API
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        from: config.from || 'noreply@flow-engine.com',
        to,
        subject: config.subject || 'Flow Engine Notification',
        text: message,
      }),
    });

    return { status: response.ok ? 'sent' : 'failed' };
  }
}
```

**Step 2: NotifyHandler 리팩토링**

`src/tasks/notify.ts`:

```typescript
import { TaskHandler, ExecutionContext } from '../types';
import { NotifyAdapter, ConsoleAdapter } from './adapters/console-adapter';
import { SlackAdapter } from './adapters/slack-adapter';
import { EmailAdapter } from './adapters/email-adapter';

export class NotifyHandler implements TaskHandler {
  private adapters: Map<string, NotifyAdapter>;

  constructor() {
    this.adapters = new Map([
      ['console', new ConsoleAdapter()],
      ['slack', new SlackAdapter()],
      ['email', new EmailAdapter()],
    ]);
  }

  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    const channels: string[] = config.channels || ['console'];
    const message = config.message || '';
    const to = config.to || '';
    const sent_results: Array<{ channel: string; status: string }> = [];
    const failed: Array<{ channel: string; error: string }> = [];

    for (const channel of channels) {
      const adapter = this.adapters.get(channel) || this.adapters.get('console')!;
      try {
        const result = await adapter.send(to, message, config);
        sent_results.push({ channel, status: result.status });
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        failed.push({ channel, error: msg });
      }
    }

    return { sent_results, failed };
  }
}
```

**Step 3: 테스트 작성**

`tests/tasks/notify-adapters.test.ts`:

```typescript
import { ConsoleAdapter } from '../../src/tasks/adapters/console-adapter';
import { SlackAdapter } from '../../src/tasks/adapters/slack-adapter';
import { EmailAdapter } from '../../src/tasks/adapters/email-adapter';
import { NotifyHandler } from '../../src/tasks/notify';

describe('NotifyAdapters', () => {
  it('ConsoleAdapter — 항상 sent_local', async () => {
    const adapter = new ConsoleAdapter();
    const result = await adapter.send('user1', 'hello', {});
    expect(result.status).toBe('sent_local');
  });

  it('SlackAdapter — 환경변수 없으면 mock_sent', async () => {
    delete process.env.SLACK_WEBHOOK_URL;
    const adapter = new SlackAdapter();
    const result = await adapter.send('#general', 'test', {});
    expect(result.status).toBe('mock_sent');
  });

  it('EmailAdapter — 환경변수 없으면 mock_sent', async () => {
    delete process.env.EMAIL_API_KEY;
    const adapter = new EmailAdapter();
    const result = await adapter.send('user@test.com', 'test', {});
    expect(result.status).toBe('mock_sent');
  });
});

describe('NotifyHandler 리팩토링', () => {
  it('여러 채널로 동시 발송', async () => {
    const handler = new NotifyHandler();
    const ctx = { execution_id: 'e1', trigger: {}, variables: {}, node_outputs: {} };
    const result = await handler.execute({
      channels: ['console', 'slack', 'email'],
      message: 'Test notification',
      to: 'admin',
    }, ctx);
    expect(result.sent_results).toHaveLength(3);
    expect(result.failed).toHaveLength(0);
  });

  it('channels 생략 시 console 기본 사용', async () => {
    const handler = new NotifyHandler();
    const ctx = { execution_id: 'e1', trigger: {}, variables: {}, node_outputs: {} };
    const result = await handler.execute({ message: 'default' }, ctx);
    expect(result.sent_results).toHaveLength(1);
    expect(result.sent_results[0].channel).toBe('console');
  });
});
```

**Step 4: 테스트 실행**

Run: `npx jest tests/tasks/notify-adapters.test.ts --verbose`
Expected: ALL PASS

**Step 5: 전체 테스트**

Run: `npx jest --verbose`
Expected: 기존 테스트 + 신규 모두 PASS (기존 notify 테스트가 리팩토링 후에도 통과하는지 확인)

**Step 6: 커밋**

```bash
git add src/tasks/adapters/ src/tasks/notify.ts tests/tasks/notify-adapters.test.ts
git commit -m "feat: 알림 채널 확장 (어댑터 패턴 — Console/Slack/Email)"
```

---

## Task 8: 전체 통합 테스트 + app.ts 통합

**Files:**
- Modify: `src/server/app.ts` — 모든 미들웨어/엔드포인트 통합 최종 확인
- Modify: `src/index.ts` — 스케줄러 부트스트랩 로그 추가

**Step 1: 전체 테스트**

Run: `npx jest --verbose`
Expected: ALL PASS (기존 + 신규 총 70+ tests)

**Step 2: 기존 테스트 호환성 확인**

기존 통합 테스트(`tests/integration/all-scenarios.test.ts`)가 미들웨어 추가 후에도 통과하는지 확인.
만약 auth 미들웨어 때문에 실패하면 테스트 환경에서 `AUTH_DISABLED=true` 설정.

**Step 3: index.ts에 스케줄러 + 새 엔드포인트 로그 추가**

```typescript
console.log('  POST   /schedules          — 스케줄 생성');
console.log('  GET    /schedules          — 스케줄 목록');
console.log('  DELETE /schedules/:id      — 스케줄 삭제');
console.log('  GET    /health             — 헬스 체크');
```

**Step 4: 최종 커밋**

```bash
git add -A
git commit -m "feat: PHASE 03 통합 완료 — 전체 테스트 PASS"
```

---

## 구현 순서 요약

| Phase | Task | 방식 | 의존성 |
|-------|------|------|--------|
| A (순차) | Task 1: 멀티테넌트 | 순차 | - |
| A (순차) | Task 2: 인증 | 순차 | Task 1 |
| B (병렬) | Task 3: Retry | 서브에이전트 | - |
| B (병렬) | Task 4: LLM 핸들러 | 서브에이전트 | - |
| B (병렬) | Task 5: DB Operation | 서브에이전트 | - |
| B (병렬) | Task 6: 스케줄러 | 서브에이전트 | - |
| B (병렬) | Task 7: 알림 채널 | 서브에이전트 | - |
| 마무리 | Task 8: 통합 테스트 | 순차 | 전부 |
