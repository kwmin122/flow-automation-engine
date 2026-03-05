import { FlowParser, ParserError } from '../../src/core/parser';
import leaveApproval from '../../workflows/leave-approval.json';
import { WorkflowDefinition } from '../../src/types';

describe('FlowParser', () => {
  const parser = new FlowParser();

  test('유효한 워크플로우를 DAG로 변환', () => {
    const dag = parser.parse(leaveApproval as WorkflowDefinition);

    expect(dag.id).toBe('wf_leave_approval');
    expect(dag.nodes.size).toBe(7);
    expect(dag.startNodeId).toBe('check_balance');
    expect(dag.edges.length).toBeGreaterThan(0);
  });

  test('모든 노드가 DAG에 포함됨', () => {
    const dag = parser.parse(leaveApproval as WorkflowDefinition);
    const nodeIds = Array.from(dag.nodes.keys());

    expect(nodeIds).toContain('check_balance');
    expect(nodeIds).toContain('check_sufficient');
    expect(nodeIds).toContain('route_approval');
    expect(nodeIds).toContain('auto_approve');
    expect(nodeIds).toContain('notify_approved');
  });

  test('엣지가 올바르게 추출됨', () => {
    const dag = parser.parse(leaveApproval as WorkflowDefinition);

    const fromCheckBalance = dag.edges.filter(e => e.from === 'check_balance');
    expect(fromCheckBalance).toHaveLength(1);
    expect(fromCheckBalance[0].to).toBe('check_sufficient');
  });

  test('순환참조 감지 시 에러', () => {
    const circular: WorkflowDefinition = {
      id: 'wf_circular',
      name: 'circular',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'a', type: 'task', name: 'A', task_type: 'notify', config: {}, next: 'b' },
        { id: 'b', type: 'task', name: 'B', task_type: 'notify', config: {}, next: 'a' },
      ],
    };

    expect(() => parser.parse(circular)).toThrow(ParserError);
    expect(() => parser.parse(circular)).toThrow(/cycle/i);
  });

  test('존재하지 않는 노드 참조 시 에러', () => {
    const badRef: WorkflowDefinition = {
      id: 'wf_badref',
      name: 'badref',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'a', type: 'task', name: 'A', task_type: 'notify', config: {}, next: 'nonexistent' },
      ],
    };

    expect(() => parser.parse(badRef)).toThrow(ParserError);
    expect(() => parser.parse(badRef)).toThrow(/nonexistent/);
  });

  test('빈 노드 배열 시 에러', () => {
    const empty: WorkflowDefinition = {
      id: 'wf_empty',
      name: 'empty',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [],
    };

    expect(() => parser.parse(empty)).toThrow(ParserError);
  });

  test('decision 노드의 조건 분기 엣지', () => {
    const dag = parser.parse(leaveApproval as WorkflowDefinition);

    const fromDecision = dag.edges.filter(e => e.from === 'check_sufficient');
    expect(fromDecision.length).toBe(2);

    const targets = fromDecision.map(e => e.to).sort();
    expect(targets).toEqual(['reject_insufficient', 'route_approval']);
  });
});
