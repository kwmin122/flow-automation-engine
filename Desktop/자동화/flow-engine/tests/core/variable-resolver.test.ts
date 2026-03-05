import { VariableResolver } from '../../src/core/variable-resolver';

describe('VariableResolver', () => {
  const resolver = new VariableResolver();

  const context = {
    trigger: { employee_id: 'emp_001', name: '김철수', days: 3 },
    variables: { max_days: 5, channels: ['slack', 'email'] },
    node_outputs: {
      node_1: { remaining: 12, status: 'active' },
      node_2: { score: 85 },
    },
  };

  test('trigger 변수 치환', () => {
    expect(resolver.resolve('{{trigger.name}}', context)).toBe('김철수');
  });

  test('variables 변수 치환', () => {
    expect(resolver.resolve('{{variables.max_days}}', context)).toBe(5);
  });

  test('node_outputs 변수 치환', () => {
    expect(resolver.resolve('{{node_1.remaining}}', context)).toBe(12);
  });

  test('중첩 경로 치환', () => {
    expect(resolver.resolve('{{node_1.status}}', context)).toBe('active');
  });

  test('문자열 내 여러 변수 치환', () => {
    const template = '{{trigger.name}}님이 {{trigger.days}}일 휴가를 신청했습니다.';
    expect(resolver.resolve(template, context)).toBe('김철수님이 3일 휴가를 신청했습니다.');
  });

  test('변수가 없으면 원본 유지', () => {
    expect(resolver.resolve('{{unknown.field}}', context)).toBe('{{unknown.field}}');
  });

  test('객체 내 변수 재귀 치환', () => {
    const obj = {
      url: '/employees/{{trigger.employee_id}}/balance',
      message: '{{trigger.name}} 조회',
    };
    const result = resolver.resolveObject(obj, context);
    expect(result).toEqual({
      url: '/employees/emp_001/balance',
      message: '김철수 조회',
    });
  });

  test('배열 내 변수 치환', () => {
    const arr = ['{{trigger.name}}', '{{variables.max_days}}'];
    const result = resolver.resolveObject(arr, context);
    expect(result).toEqual(['김철수', 5]);
  });

  test('변수만 있는 경우 원래 타입 유지', () => {
    expect(resolver.resolve('{{trigger.days}}', context)).toBe(3);
    expect(typeof resolver.resolve('{{trigger.days}}', context)).toBe('number');
  });

  test('배열 변수 치환 시 배열 유지', () => {
    expect(resolver.resolve('{{variables.channels}}', context)).toEqual(['slack', 'email']);
  });
});
