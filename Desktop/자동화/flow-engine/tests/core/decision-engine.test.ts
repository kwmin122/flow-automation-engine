import { DecisionEngine } from '../../src/core/decision-engine';
import { ExecutionContext } from '../../src/types';

describe('DecisionEngine', () => {
  const engine = new DecisionEngine();

  const context: ExecutionContext = {
    execution_id: 'exec_001',
    trigger: { days: 3, type: 'annual' },
    variables: { max_auto_approve: 3 },
    node_outputs: {
      check_balance: { remaining: 12 },
      score_node: { score: 85 },
    },
  };

  describe('decision (IF/ELSE)', () => {
    test('조건 true → then 노드 반환', () => {
      const config = {
        conditions: [
          { if: '{{check_balance.remaining}} >= {{trigger.days}}', then: 'approve' },
          { else: 'reject' },
        ],
      };
      expect(engine.evaluateDecision(config, context)).toBe('approve');
    });

    test('조건 false → else 노드 반환', () => {
      const ctx = {
        ...context,
        node_outputs: { check_balance: { remaining: 1 } },
      };
      const config = {
        conditions: [
          { if: '{{check_balance.remaining}} >= {{trigger.days}}', then: 'approve' },
          { else: 'reject' },
        ],
      };
      expect(engine.evaluateDecision(config, ctx)).toBe('reject');
    });

    test('다중 조건 중 첫 번째 매칭', () => {
      const config = {
        conditions: [
          { if: '{{trigger.days}} <= 3', then: 'auto' },
          { if: '{{trigger.days}} <= 7', then: 'manager' },
          { else: 'director' },
        ],
      };
      expect(engine.evaluateDecision(config, context)).toBe('auto');
    });
  });

  describe('switch', () => {
    test('값 매칭 시 해당 노드 반환', () => {
      const config = {
        expression: '{{trigger.type}}',
        cases: [
          { value: 'annual', then: 'annual_flow' },
          { value: 'sick', then: 'sick_flow' },
        ],
        default: 'other_flow',
      };
      expect(engine.evaluateSwitch(config, context)).toBe('annual_flow');
    });

    test('매칭 없으면 default 반환', () => {
      const ctx = { ...context, trigger: { ...context.trigger, type: 'special' } };
      const config = {
        expression: '{{trigger.type}}',
        cases: [
          { value: 'annual', then: 'annual_flow' },
          { value: 'sick', then: 'sick_flow' },
        ],
        default: 'other_flow',
      };
      expect(engine.evaluateSwitch(config, ctx)).toBe('other_flow');
    });
  });
});
