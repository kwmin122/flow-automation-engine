import { FlowExecutor } from '../../src/core/executor';
import { FlowParser } from '../../src/core/parser';
import { MemoryStore } from '../../src/state/memory-store';
import { TaskHandler, ExecutionContext, WorkflowDefinition } from '../../src/types';

class MockTaskHandler implements TaskHandler {
  calls: Array<{ config: any; context: ExecutionContext }> = [];

  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    this.calls.push({ config, context });
    return config.mock_output ?? { success: true };
  }
}

describe('FlowExecutor', () => {
  let store: MemoryStore;
  let mockHandler: MockTaskHandler;
  let executor: FlowExecutor;
  const parser = new FlowParser();

  beforeEach(() => {
    store = new MemoryStore();
    mockHandler = new MockTaskHandler();
    executor = new FlowExecutor(store, { default: mockHandler });
  });

  test('선형 워크플로우 순차 실행', async () => {
    const workflow: WorkflowDefinition = {
      id: 'wf_linear',
      name: 'Linear',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'a', type: 'task', name: 'A', task_type: 'notify', config: { mock_output: { step: 'a' } }, next: 'b' },
        { id: 'b', type: 'task', name: 'B', task_type: 'notify', config: { mock_output: { step: 'b' } }, next: 'c' },
        { id: 'c', type: 'task', name: 'C', task_type: 'notify', config: { mock_output: { step: 'c' } }, next: null },
      ],
    };

    const dag = parser.parse(workflow);
    const execId = await executor.execute(dag, {});

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['a'].status).toBe('COMPLETED');
    expect(exec?.node_states['b'].status).toBe('COMPLETED');
    expect(exec?.node_states['c'].status).toBe('COMPLETED');
    expect(mockHandler.calls).toHaveLength(3);
  });

  test('decision 분기 실행', async () => {
    const workflow: WorkflowDefinition = {
      id: 'wf_branch',
      name: 'Branch',
      version: 1,
      trigger: { type: 'manual', config: {} },
      variables: { threshold: 70 },
      nodes: [
        {
          id: 'score', type: 'task', name: 'Score', task_type: 'api_call',
          config: { mock_output: { value: 85 } }, next: 'decide',
        },
        {
          id: 'decide', type: 'control', name: 'Decide', control_type: 'decision',
          config: {
            conditions: [
              { if: '{{score.value}} >= 70', then: 'pass' },
              { else: 'fail' },
            ],
          },
        },
        { id: 'pass', type: 'task', name: 'Pass', task_type: 'notify', config: {}, next: null },
        { id: 'fail', type: 'task', name: 'Fail', task_type: 'notify', config: {}, next: null },
      ],
    };

    const dag = parser.parse(workflow);
    const execId = await executor.execute(dag, {});

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['pass'].status).toBe('COMPLETED');
    expect(exec?.node_states['fail']).toBeUndefined();
  });

  test('실행 실패 시 상태가 FAILED', async () => {
    const failHandler: TaskHandler = {
      async execute() { throw new Error('Task failed!'); },
    };

    const failExecutor = new FlowExecutor(store, { default: failHandler });

    const workflow: WorkflowDefinition = {
      id: 'wf_fail',
      name: 'Fail',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'a', type: 'task', name: 'A', task_type: 'notify', config: {}, next: null },
      ],
    };

    const dag = parser.parse(workflow);
    const execId = await failExecutor.execute(dag, {});

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('FAILED');
    expect(exec?.error?.node_id).toBe('a');
  });

  test('loop 배열 순회 실행', async () => {
    const workflow: WorkflowDefinition = {
      id: 'wf_loop',
      name: 'Loop',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        {
          id: 'loop_node', type: 'control', name: 'Loop', control_type: 'loop',
          config: { items: [1, 2, 3], body: ['process'] },
          next: null,
        },
        {
          id: 'process', type: 'task', name: 'Process', task_type: 'notify',
          config: {}, next: null,
        },
      ],
    };

    const dag = parser.parse(workflow);
    const execId = await executor.execute(dag, {});

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['loop_node']?.status).toBe('COMPLETED');
    expect(exec?.node_outputs['loop_node']?.iterations).toBe(3);
  });

  test('parallel 병렬 실행', async () => {
    const workflow: WorkflowDefinition = {
      id: 'wf_parallel',
      name: 'Parallel',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        {
          id: 'par', type: 'control', name: 'Par', control_type: 'parallel',
          config: { branches: ['branch_a', 'branch_b'] },
          next: null,
        },
        { id: 'branch_a', type: 'task', name: 'A', task_type: 'notify', config: { mock_output: { a: true } }, next: null },
        { id: 'branch_b', type: 'task', name: 'B', task_type: 'notify', config: { mock_output: { b: true } }, next: null },
      ],
    };

    const dag = parser.parse(workflow);
    const execId = await executor.execute(dag, {});

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['branch_a']?.status).toBe('COMPLETED');
    expect(exec?.node_states['branch_b']?.status).toBe('COMPLETED');
  });

  test('변수 치환이 context에 반영됨', async () => {
    const workflow: WorkflowDefinition = {
      id: 'wf_vars',
      name: 'Vars',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        {
          id: 'a', type: 'task', name: 'A', task_type: 'api_call',
          config: { url: '/api/{{trigger.id}}', mock_output: { data: 'ok' } },
          next: null,
        },
      ],
    };

    const dag = parser.parse(workflow);
    await executor.execute(dag, { id: '123' });

    expect(mockHandler.calls[0].config.url).toBe('/api/123');
  });
});
