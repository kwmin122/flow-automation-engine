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
      await this.executeNode(executionId, dag.startNodeId, dag);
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

  private async executeNode(executionId: string, nodeId: string, dag: FlowDAG): Promise<void> {
    const node = dag.nodes.get(nodeId);
    if (!node) throw Object.assign(new Error(`Node not found: ${nodeId}`), { nodeId });

    const exec = await this.store.getExecution(executionId);
    if (!exec) throw new Error(`Execution not found: ${executionId}`);

    const context: ExecutionContext = {
      execution_id: executionId,
      trigger: exec.trigger_data,
      variables: exec.variables,
      node_outputs: exec.node_outputs,
    };

    await this.store.updateNodeState(executionId, nodeId, {
      node_id: nodeId,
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
        result = await handler.execute(resolvedConfig, context);
        nextNodeId = node.next;

      } else if (node.type === 'control') {
        if (node.control_type === 'decision') {
          nextNodeId = this.decisionEngine.evaluateDecision(node.config, context);
        } else if (node.control_type === 'switch') {
          nextNodeId = this.decisionEngine.evaluateSwitch(node.config, context);
        }
        result = { next: nextNodeId };
      }

      await this.store.updateNodeState(executionId, nodeId, {
        node_id: nodeId,
        status: 'COMPLETED',
        started_at: exec.node_states[nodeId]?.started_at,
        completed_at: new Date().toISOString(),
        result,
        retry_count: 0,
      });

      if (result !== undefined) {
        const updatedExec = await this.store.getExecution(executionId);
        if (updatedExec) {
          updatedExec.node_outputs[nodeId] = result;
          await this.store.updateExecution(executionId, {
            node_outputs: updatedExec.node_outputs,
          });
        }
      }

      if (nextNodeId) {
        await this.executeNode(executionId, nextNodeId, dag);
      }

    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      await this.store.updateNodeState(executionId, nodeId, {
        node_id: nodeId,
        status: 'FAILED',
        completed_at: new Date().toISOString(),
        error: message,
        retry_count: 0,
      });

      if (node.on_error) {
        await this.executeNode(executionId, node.on_error, dag);
        return;
      }

      throw Object.assign(new Error(message), { nodeId });
    }
  }
}
