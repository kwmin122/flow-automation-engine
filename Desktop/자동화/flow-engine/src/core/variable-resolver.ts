interface ResolverContext {
  trigger: Record<string, any>;
  variables: Record<string, any>;
  node_outputs: Record<string, any>;
}

export class VariableResolver {
  private readonly pattern = /\{\{([^}]+)\}\}/g;

  resolve(template: string, context: ResolverContext): any {
    // 템플릿 전체가 단일 변수인 경우 → 원래 타입 유지
    const singleMatch = template.match(/^\{\{([^}]+)\}\}$/);
    if (singleMatch) {
      const value = this.getValueByPath(singleMatch[1].trim(), context);
      return value !== undefined ? value : template;
    }

    // 문자열 내 여러 변수 → 문자열로 치환
    return template.replace(this.pattern, (match, path) => {
      const value = this.getValueByPath(path.trim(), context);
      return value !== undefined ? String(value) : match;
    });
  }

  resolveObject<T>(obj: T, context: ResolverContext): T {
    if (typeof obj === 'string') {
      return this.resolve(obj, context) as T;
    }
    if (Array.isArray(obj)) {
      return obj.map(item => this.resolveObject(item, context)) as T;
    }
    if (obj !== null && typeof obj === 'object') {
      const result: Record<string, any> = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.resolveObject(value, context);
      }
      return result as T;
    }
    return obj;
  }

  private getValueByPath(path: string, context: ResolverContext): any {
    const parts = path.split('.');
    const root = parts[0];
    const rest = parts.slice(1);

    let value: any;
    if (root === 'trigger') {
      value = context.trigger;
    } else if (root === 'variables') {
      value = context.variables;
    } else if (root in context.node_outputs) {
      value = context.node_outputs[root];
    } else {
      return undefined;
    }

    for (const part of rest) {
      if (value === null || value === undefined) return undefined;
      value = value[part];
    }

    return value;
  }
}
