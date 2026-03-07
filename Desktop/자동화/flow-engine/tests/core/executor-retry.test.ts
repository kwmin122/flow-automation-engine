import { FlowExecutor } from '../../src/core/executor';
import { MemoryStore } from '../../src/state/memory-store';
import { FlowDAG, TaskHandler } from '../../src/types';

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
