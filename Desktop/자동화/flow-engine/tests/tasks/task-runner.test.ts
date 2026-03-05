import { TaskRunner } from '../../src/tasks/task-runner';
import { ExecutionContext } from '../../src/types';

describe('TaskRunner', () => {
  const runner = new TaskRunner();
  const ctx: ExecutionContext = {
    execution_id: 'test', trigger: {}, variables: {}, node_outputs: {},
  };

  test('transform — filter 동작', async () => {
    const result = await runner.run('transform', {
      input: [1, 2, 3, 4, 5],
      operations: [{ type: 'filter', params: { condition: 'item > 3' } }],
    }, ctx);
    expect(result).toEqual([4, 5]);
  });

  test('transform — map 동작', async () => {
    const result = await runner.run('transform', {
      input: [{ name: 'A', score: 10 }, { name: 'B', score: 20 }],
      operations: [{ type: 'pick', params: { fields: ['name'] } }],
    }, ctx);
    expect(result).toEqual([{ name: 'A' }, { name: 'B' }]);
  });

  test('transform — sort 동작', async () => {
    const result = await runner.run('transform', {
      input: [3, 1, 2],
      operations: [{ type: 'sort', params: {} }],
    }, ctx);
    expect(result).toEqual([1, 2, 3]);
  });

  test('notify — 로컬에서 로그 반환', async () => {
    const result = await runner.run('notify', {
      channels: ['slack'],
      message: 'Test notification',
    }, ctx);
    expect(result.sent_results).toHaveLength(1);
    expect(result.sent_results[0].channel).toBe('slack');
    expect(result.sent_results[0].status).toBe('sent_local');
  });

  test('알 수 없는 task_type → 에러', async () => {
    await expect(runner.run('unknown_type' as any, {}, ctx)).rejects.toThrow(/unknown_type/i);
  });
});
