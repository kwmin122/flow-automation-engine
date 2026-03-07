import { FlowDAG, NodeDefinition, Execution, NodeState, ExecutionContext, TaskHandler } from '../types';
import { StateStore } from '../types';
import { VariableResolver } from './variable-resolver';
import { DecisionEngine } from './decision-engine';

export class FlowExecutor {
  private variableResolver = new VariableResolver();
  private decisionEngine = new DecisionEngine();

  constructor(
    private store: StateStore,
    private handlers: Record<string, TaskHandler>,
  ) {}

  private async executeWithRetry(
    node: NodeDefinition,
    handler: TaskHandler,
    resolvedConfig: Record<string, any>,
    context: ExecutionContext,
  ): Promise<{ result: any; retryCount: number }> {
    const retry = node.retry;
    const maxAttempts = retry ? retry.max_attempts : 1;
    const MAX_DELAY = 30000;
    let lastError: Error = new Error('unknown');

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await handler.execute(resolvedConfig, context);
        return { result, retryCount: attempt - 1 };
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        if (attempt < maxAttempts && retry) {
          const delay = retry.backoff === 'exponential'
            ? Math.min(retry.delay_ms * Math.pow(2, attempt - 1), MAX_DELAY)
            : Math.min(retry.delay_ms * attempt, MAX_DELAY);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError;
  }

  async execute(dag: FlowDAG, triggerData: Record<string, any>): Promise<string> {
    const executionId = `exec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const execution: Execution = {
      id: executionId,
      flow_id: dag.id,
      status: 'RUNNING',
      trigger_data: triggerData,
      variables: { ...dag.variables },
      node_states: {},
      node_outputs: {},
      started_at: new Date().toISOString(),
    };

    await this.store.createExecution(execution);

    try {
      await this.runFrom(executionId, dag.startNodeId, dag);
      await this.store.updateExecution(executionId, {
        status: 'COMPLETED',
        completed_at: new Date().toISOString(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.store.updateExecution(executionId, {
        status: 'FAILED',
        completed_at: new Date().toISOString(),
        error: { node_id: (error as any).nodeId || 'unknown', message },
      });
    }

    return executionId;
  }

  private async runFrom(executionId: string, startNodeId: string, dag: FlowDAG): Promise<void> {
    let currentNodeId: string | null | undefined = startNodeId;

    while (currentNodeId) {
      const node = dag.nodes.get(currentNodeId);
      if (!node) throw Object.assign(new Error(`Node not found: ${currentNodeId}`), { nodeId: currentNodeId });

      const exec = await this.store.getExecution(executionId);
      if (!exec) throw new Error(`Execution not found: ${executionId}`);

      const context: ExecutionContext = {
        execution_id: executionId,
        trigger: exec.trigger_data,
        variables: exec.variables,
        node_outputs: exec.node_outputs,
      };

      await this.store.updateNodeState(executionId, currentNodeId, {
        node_id: currentNodeId,
        status: 'RUNNING',
        started_at: new Date().toISOString(),
        retry_count: 0,
      });

      try {
        let result: any;
        let nextNodeId: string | null | undefined;

        if (node.type === 'task') {
          const resolvedConfig = this.variableResolver.resolveObject(node.config, {
            trigger: context.trigger,
            variables: context.variables,
            node_outputs: context.node_outputs,
          });

          const handler = this.handlers[node.task_type || ''] || this.handlers['default'];
          if (!handler) throw new Error(`No handler for task type: ${node.task_type}`);

          const { result: taskResult, retryCount } = await this.executeWithRetry(node, handler, resolvedConfig, context);
          result = taskResult;
          nextNodeId = node.next;

          // Save completed state with actual retry count
          await this.store.updateNodeState(executionId, currentNodeId, {
            node_id: currentNodeId,
            status: 'COMPLETED',
            completed_at: new Date().toISOString(),
            result,
            retry_count: retryCount,
          });

          // Save result to node_outputs
          if (result !== undefined) {
            await this.store.updateExecution(executionId, {
              node_outputs: { [currentNodeId]: result },
            });
          }

          // Skip the generic updateNodeState below since we already did it
          currentNodeId = nextNodeId;
          continue;

        } else if (node.type === 'control') {
          if (node.control_type === 'decision') {
            nextNodeId = this.decisionEngine.evaluateDecision(node.config, context);
          } else if (node.control_type === 'switch') {
            nextNodeId = this.decisionEngine.evaluateSwitch(node.config, context);
          } else if (node.control_type === 'loop') {
            result = await this.executeLoop(executionId, node, dag, context);
            nextNodeId = node.next;
          } else if (node.control_type === 'parallel') {
            result = await this.executeParallel(executionId, node, dag, context);
            nextNodeId = node.next;
          }
          if (!result) result = { next: nextNodeId };
        }

        // Save node completed state
        await this.store.updateNodeState(executionId, currentNodeId, {
          node_id: currentNodeId,
          status: 'COMPLETED',
          completed_at: new Date().toISOString(),
          result,
          retry_count: 0,
        });

        // Save result to node_outputs
        if (result !== undefined) {
          await this.store.updateExecution(executionId, {
            node_outputs: { [currentNodeId]: result },
          });
        }

        currentNodeId = nextNodeId;

      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        await this.store.updateNodeState(executionId, currentNodeId!, {
          node_id: currentNodeId!,
          status: 'FAILED',
          completed_at: new Date().toISOString(),
          error: message,
          retry_count: 0,
        });

        if (node.on_error) {
          currentNodeId = node.on_error;
          continue;
        }

        throw Object.assign(new Error(message), { nodeId: currentNodeId });
      }
    }
  }

  private async executeLoop(
    executionId: string, node: NodeDefinition, dag: FlowDAG, context: ExecutionContext,
  ): Promise<any> {
    const resolvedConfig = this.variableResolver.resolveObject(node.config, {
      trigger: context.trigger,
      variables: context.variables,
      node_outputs: context.node_outputs,
    });

    const items = resolvedConfig.items || [];
    const bodyNodeIds: string[] = resolvedConfig.body || [];
    const results: any[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      // Store loop item in node_outputs so body nodes can reference it
      await this.store.updateExecution(executionId, {
        node_outputs: { [`${node.id}_item`]: item, [`${node.id}_index`]: i },
      });

      for (const bodyNodeId of bodyNodeIds) {
        await this.runFrom(executionId, bodyNodeId, dag);
      }

      const exec = await this.store.getExecution(executionId);
      results.push(item);
    }

    return { iterations: items.length, results };
  }

  private async executeParallel(
    executionId: string, node: NodeDefinition, dag: FlowDAG, context: ExecutionContext,
  ): Promise<any> {
    const branchIds: string[] = node.config.branches || [];

    await Promise.all(
      branchIds.map(branchId => this.runFrom(executionId, branchId, dag))
    );

    return { branches: branchIds, completed: true };
  }
}
