import { StateStore, WorkflowDefinition, Execution, NodeState } from '../types';

export class MemoryStore implements StateStore {
  private workflows = new Map<string, WorkflowDefinition>();
  private executions = new Map<string, Execution>();

  async saveWorkflow(workflow: WorkflowDefinition): Promise<void> {
    this.workflows.set(workflow.id, structuredClone(workflow));
  }

  async getWorkflow(id: string): Promise<WorkflowDefinition | null> {
    return this.workflows.get(id) ?? null;
  }

  async listWorkflows(tenantId?: string): Promise<WorkflowDefinition[]> {
    const all = Array.from(this.workflows.values());
    if (tenantId) return all.filter(w => w.tenant_id === tenantId);
    return all;
  }

  async deleteWorkflow(id: string): Promise<void> {
    this.workflows.delete(id);
  }

  async createExecution(data: Execution): Promise<void> {
    this.executions.set(data.id, structuredClone(data));
  }

  async getExecution(id: string): Promise<Execution | null> {
    return this.executions.get(id) ?? null;
  }

  async listExecutions(flowId?: string, tenantId?: string): Promise<Execution[]> {
    let all = Array.from(this.executions.values());
    if (tenantId) all = all.filter(e => e.tenant_id === tenantId);
    if (flowId) all = all.filter(e => e.flow_id === flowId);
    return all;
  }

  async updateNodeState(execId: string, nodeId: string, state: NodeState): Promise<void> {
    const exec = this.executions.get(execId);
    if (!exec) throw new Error(`Execution not found: ${execId}`);
    exec.node_states[nodeId] = structuredClone(state);
  }

  async updateExecution(id: string, updates: Partial<Execution>): Promise<void> {
    const exec = this.executions.get(id);
    if (!exec) throw new Error(`Execution not found: ${id}`);

    // Deep merge for nested record fields
    if (updates.node_states) {
      exec.node_states = { ...exec.node_states, ...updates.node_states };
      delete updates.node_states;
    }
    if (updates.node_outputs) {
      exec.node_outputs = { ...exec.node_outputs, ...updates.node_outputs };
      delete updates.node_outputs;
    }

    Object.assign(exec, updates);
  }
}
