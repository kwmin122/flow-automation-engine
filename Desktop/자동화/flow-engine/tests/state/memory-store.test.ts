import { MemoryStore } from '../../src/state/memory-store';
import { WorkflowDefinition, Execution, NodeState } from '../../src/types';

describe('MemoryStore', () => {
  let store: MemoryStore;

  beforeEach(() => {
    store = new MemoryStore();
  });

  const sampleWorkflow: WorkflowDefinition = {
    id: 'wf_test',
    name: 'Test Flow',
    version: 1,
    trigger: { type: 'manual', config: {} },
    nodes: [{ id: 'n1', type: 'task', name: 'T1', task_type: 'notify', config: {} }],
  };

  test('워크플로우 CRUD', async () => {
    await store.saveWorkflow(sampleWorkflow);
    const got = await store.getWorkflow('wf_test');
    expect(got).toEqual(sampleWorkflow);

    const list = await store.listWorkflows();
    expect(list).toHaveLength(1);

    await store.deleteWorkflow('wf_test');
    expect(await store.getWorkflow('wf_test')).toBeNull();
  });

  test('실행 생성 및 조회', async () => {
    const exec: Execution = {
      id: 'exec_001',
      flow_id: 'wf_test',
      status: 'RUNNING',
      trigger_data: {},
      variables: {},
      node_states: {},
      node_outputs: {},
      started_at: new Date().toISOString(),
    };

    await store.createExecution(exec);
    const got = await store.getExecution('exec_001');
    expect(got?.status).toBe('RUNNING');
  });

  test('노드 상태 업데이트', async () => {
    const exec: Execution = {
      id: 'exec_002',
      flow_id: 'wf_test',
      status: 'RUNNING',
      trigger_data: {},
      variables: {},
      node_states: {},
      node_outputs: {},
      started_at: new Date().toISOString(),
    };

    await store.createExecution(exec);

    const nodeState: NodeState = {
      node_id: 'n1',
      status: 'COMPLETED',
      result: { ok: true },
      retry_count: 0,
    };

    await store.updateNodeState('exec_002', 'n1', nodeState);
    const updated = await store.getExecution('exec_002');
    expect(updated?.node_states['n1'].status).toBe('COMPLETED');
  });

  test('워크플로우 tenant 필터링', async () => {
    const wf1 = { id: 'wf1', name: 'W1', version: 1, tenant_id: 'a', trigger: { type: 'manual', config: {} }, nodes: [] };
    const wf2 = { id: 'wf2', name: 'W2', version: 1, tenant_id: 'b', trigger: { type: 'manual', config: {} }, nodes: [] };
    await store.saveWorkflow(wf1 as any);
    await store.saveWorkflow(wf2 as any);
    const result = await store.listWorkflows('a');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('wf1');
  });

  test('실행 목록 필터링', async () => {
    await store.createExecution({
      id: 'e1', flow_id: 'wf_a', status: 'RUNNING',
      trigger_data: {}, variables: {}, node_states: {}, node_outputs: {},
      started_at: new Date().toISOString(),
    });
    await store.createExecution({
      id: 'e2', flow_id: 'wf_b', status: 'RUNNING',
      trigger_data: {}, variables: {}, node_states: {}, node_outputs: {},
      started_at: new Date().toISOString(),
    });

    const all = await store.listExecutions();
    expect(all).toHaveLength(2);

    const filtered = await store.listExecutions('wf_a');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].flow_id).toBe('wf_a');
  });
});
