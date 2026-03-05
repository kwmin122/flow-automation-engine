import { FlowParser } from '../../src/core/parser';
import { FlowExecutor } from '../../src/core/executor';
import { MemoryStore } from '../../src/state/memory-store';
import { TaskHandler, ExecutionContext } from '../../src/types';
import leaveApproval from '../../workflows/leave-approval.json';

class StubTaskHandler implements TaskHandler {
  private responses: Record<string, any>;
  log: string[] = [];

  constructor(responses: Record<string, any>) {
    this.responses = responses;
  }

  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    const nodeId = Object.keys(this.responses).find(key =>
      JSON.stringify(config).includes(key)
    );
    this.log.push(JSON.stringify(config).slice(0, 100));
    return this.responses[nodeId || 'default'] ?? { success: true };
  }
}

describe('휴가 승인 워크플로우 통합 테스트', () => {
  const parser = new FlowParser();

  test('연차 충분 + 3일 이하 → 자동 승인', async () => {
    const store = new MemoryStore();
    const handler = new StubTaskHandler({
      balance: { remaining: 15 },
      default: { success: true },
    });

    const executor = new FlowExecutor(store, { default: handler });
    const dag = parser.parse(leaveApproval as any);

    const execId = await executor.execute(dag, {
      employee_id: 'emp_001',
      name: '김철수',
      days: 2,
      request_id: 'req_001',
    });

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');

    expect(exec?.node_states['check_balance']?.status).toBe('COMPLETED');
    expect(exec?.node_states['check_sufficient']?.status).toBe('COMPLETED');
    expect(exec?.node_states['route_approval']?.status).toBe('COMPLETED');
    expect(exec?.node_states['auto_approve']?.status).toBe('COMPLETED');
    expect(exec?.node_states['notify_approved']?.status).toBe('COMPLETED');

    expect(exec?.node_states['reject_insufficient']).toBeUndefined();
    expect(exec?.node_states['manager_approve']).toBeUndefined();
  });

  test('연차 충분 + 5일 → 팀장 승인', async () => {
    const store = new MemoryStore();
    const handler = new StubTaskHandler({
      balance: { remaining: 15 },
      default: { success: true },
    });

    const executor = new FlowExecutor(store, { default: handler });
    const dag = parser.parse(leaveApproval as any);

    const execId = await executor.execute(dag, {
      employee_id: 'emp_001',
      name: '김철수',
      days: 5,
      request_id: 'req_002',
    });

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['manager_approve']?.status).toBe('COMPLETED');
    expect(exec?.node_states['auto_approve']).toBeUndefined();
  });

  test('연차 부족 → 거절', async () => {
    const store = new MemoryStore();
    const handler = new StubTaskHandler({
      balance: { remaining: 1 },
      default: { success: true },
    });

    const executor = new FlowExecutor(store, { default: handler });
    const dag = parser.parse(leaveApproval as any);

    const execId = await executor.execute(dag, {
      employee_id: 'emp_001',
      name: '김철수',
      days: 5,
    });

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['reject_insufficient']?.status).toBe('COMPLETED');
    expect(exec?.node_states['auto_approve']).toBeUndefined();
    expect(exec?.node_states['manager_approve']).toBeUndefined();
  });
});
