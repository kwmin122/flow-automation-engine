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
      operation: 'put', table: 'users_test1',
      item: { id: 'u1', name: 'Park' },
    }, ctx);

    const result = await handler.execute({
      operation: 'get', table: 'users_test1', key: { id: 'u1' },
    }, ctx);
    expect(result.name).toBe('Park');
  });

  it('query 조건 필터', async () => {
    await handler.execute({ operation: 'put', table: 'emp_test', item: { id: '1', dept: 'eng', name: 'A' } }, ctx);
    await handler.execute({ operation: 'put', table: 'emp_test', item: { id: '2', dept: 'sales', name: 'B' } }, ctx);
    await handler.execute({ operation: 'put', table: 'emp_test', item: { id: '3', dept: 'eng', name: 'C' } }, ctx);

    const result = await handler.execute({
      operation: 'query', table: 'emp_test',
      condition: { field: 'dept', value: 'eng' },
    }, ctx);
    expect(result).toHaveLength(2);
  });

  it('delete 동작', async () => {
    await handler.execute({ operation: 'put', table: 'tmp_test', item: { id: 'x', v: 1 } }, ctx);
    await handler.execute({ operation: 'delete', table: 'tmp_test', key: { id: 'x' } }, ctx);
    const result = await handler.execute({ operation: 'get', table: 'tmp_test', key: { id: 'x' } }, ctx);
    expect(result).toBeNull();
  });

  it('알 수 없는 operation → 에러', async () => {
    await expect(handler.execute({
      operation: 'invalid', table: 'test',
    }, ctx)).rejects.toThrow('Unknown DB operation');
  });
});
