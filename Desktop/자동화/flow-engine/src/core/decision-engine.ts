import { ExecutionContext } from '../types';
import { VariableResolver } from './variable-resolver';
import { ExpressionParser } from './expression-parser';

export class DecisionEngine {
  private variableResolver = new VariableResolver();
  private expressionParser = new ExpressionParser();

  evaluateDecision(config: Record<string, any>, context: ExecutionContext): string {
    const resolverCtx = {
      trigger: context.trigger,
      variables: context.variables,
      node_outputs: context.node_outputs,
    };

    for (const condition of config.conditions) {
      if (condition.if) {
        const resolved = this.variableResolver.resolve(condition.if, resolverCtx);
        const expression = typeof resolved === 'string' ? resolved : String(resolved);
        if (this.expressionParser.evaluate(expression)) {
          return condition.then;
        }
      }
      if (condition.else) {
        return condition.else;
      }
    }

    throw new Error('No condition matched and no else branch defined');
  }

  evaluateSwitch(config: Record<string, any>, context: ExecutionContext): string {
    const resolverCtx = {
      trigger: context.trigger,
      variables: context.variables,
      node_outputs: context.node_outputs,
    };

    const value = String(this.variableResolver.resolve(config.expression, resolverCtx));

    for (const c of config.cases) {
      if (value === c.value) {
        return c.then;
      }
    }

    if (config.default) return config.default;
    throw new Error(`Switch: no case matched for value "${value}" and no default defined`);
  }
}
