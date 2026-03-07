import { TaskHandler, ExecutionContext } from '../types';

const localDb = new Map<string, Map<string, any>>();

function getTable(name: string): Map<string, any> {
  if (!localDb.has(name)) localDb.set(name, new Map());
  return localDb.get(name)!;
}

export class DbOperationHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    if (config.mock_output !== undefined) return config.mock_output;

    const table = getTable(config.table);

    switch (config.operation) {
      case 'put': {
        const item = config.item;
        table.set(item.id, structuredClone(item));
        return { success: true, id: item.id };
      }
      case 'get': {
        const item = table.get(config.key.id);
        return item ? structuredClone(item) : null;
      }
      case 'query': {
        const { field, value } = config.condition;
        const results = Array.from(table.values()).filter(item => item[field] === value);
        return results.map(r => structuredClone(r));
      }
      case 'update': {
        const existing = table.get(config.key.id);
        if (!existing) return null;
        const updated = { ...existing, ...config.updates };
        table.set(config.key.id, updated);
        return structuredClone(updated);
      }
      case 'delete': {
        table.delete(config.key.id);
        return { success: true };
      }
      default:
        throw new Error(`Unknown DB operation: ${config.operation}`);
    }
  }
}
