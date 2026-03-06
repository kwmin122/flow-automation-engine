import { FlowParser } from '../../src/core/parser';
import { FlowExecutor } from '../../src/core/executor';
import { MemoryStore } from '../../src/state/memory-store';
import { TaskHandler, ExecutionContext } from '../../src/types';

import leaveApproval from '../../workflows/leave-approval.json';
import crmNotification from '../../workflows/crm-notification.json';
import payroll from '../../workflows/payroll.json';
import bidAnalysis from '../../workflows/bid-analysis.json';

const mockHandler: TaskHandler = {
  async execute(config: Record<string, any>, ctx: ExecutionContext) {
    return config.mock_output ?? { success: true };
  },
};

describe('전체 시나리오 검증', () => {
  const parser = new FlowParser();

  test.each([
    ['휴가 승인', leaveApproval, { employee_id: 'e1', name: '김', days: 2, request_id: 'r1' }],
    ['CRM 알림', crmNotification, { customer_id: 'c1', event_type: 'signup' }],
    ['근태/급여', payroll, {}],
    ['입찰 분석', bidAnalysis, { bid_id: 'BID-001', title: '테스트 입찰' }],
  ])('%s 워크플로우 — 정상 실행 완료', async (name, workflow, triggerData) => {
    const store = new MemoryStore();
    const executor = new FlowExecutor(store, { default: mockHandler });
    const dag = parser.parse(workflow as any);

    const execId = await executor.execute(dag, triggerData);
    const exec = await store.getExecution(execId);

    expect(exec?.status).toBe('COMPLETED');
  });
});
