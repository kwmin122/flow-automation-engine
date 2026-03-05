import { TaskHandler, ExecutionContext } from '../types';

export class TransformHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    let data = config.input;

    for (const op of config.operations || []) {
      data = this.applyOperation(data, op);
    }

    return data;
  }

  private applyOperation(data: any, op: { type: string; params: Record<string, any> }): any {
    if (!Array.isArray(data)) return data;

    switch (op.type) {
      case 'filter':
        return this.filterData(data, op.params);
      case 'sort':
        return this.sortData(data, op.params);
      case 'pick':
        return this.pickFields(data, op.params);
      case 'flatten':
        return data.flat();
      default:
        return data;
    }
  }

  private filterData(data: any[], params: Record<string, any>): any[] {
    const condition = params.condition as string;
    const match = condition.match(/^item(?:\.(\w+))?\s*(>|>=|<|<=|==|!=)\s*(.+)$/);
    if (!match) return data;

    const [, field, op, rawValue] = match;
    const value = isNaN(Number(rawValue)) ? rawValue.trim() : Number(rawValue);

    return data.filter(item => {
      const itemVal = field ? item[field] : item;
      switch (op) {
        case '>':  return itemVal > value;
        case '>=': return itemVal >= value;
        case '<':  return itemVal < value;
        case '<=': return itemVal <= value;
        case '==': return itemVal === value;
        case '!=': return itemVal !== value;
        default: return true;
      }
    });
  }

  private sortData(data: any[], params: Record<string, any>): any[] {
    const field = params.field as string | undefined;
    const order = params.order === 'desc' ? -1 : 1;

    return [...data].sort((a, b) => {
      const va = field ? a[field] : a;
      const vb = field ? b[field] : b;
      return va < vb ? -order : va > vb ? order : 0;
    });
  }

  private pickFields(data: any[], params: Record<string, any>): any[] {
    const fields = params.fields as string[];
    return data.map(item => {
      const picked: Record<string, any> = {};
      for (const f of fields) {
        if (f in item) picked[f] = item[f];
      }
      return picked;
    });
  }
}
