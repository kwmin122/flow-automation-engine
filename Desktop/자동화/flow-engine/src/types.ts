// === Workflow Definition Types ===

export interface WorkflowDefinition {
  id: string;
  name: string;
  version: number;
  description?: string;
  tenant_id?: string;
  trigger: TriggerDefinition;
  variables?: Record<string, any>;
  nodes: NodeDefinition[];
}

export interface TriggerDefinition {
  type: 'webhook' | 'schedule' | 'manual' | 'email_received' | 'file_watch';
  config: Record<string, any>;
}

export type TaskType =
  | 'api_call' | 'llm' | 'notify' | 'db_operation'
  | 'transform' | 'file_generate' | 'code_execute' | 'openclaw';

export type ControlType =
  | 'decision' | 'switch' | 'loop' | 'parallel' | 'wait';

export interface NodeDefinition {
  id: string;
  type: 'task' | 'control';
  name: string;
  task_type?: TaskType;
  control_type?: ControlType;
  config: Record<string, any>;
  next?: string | null;
  on_error?: string;
  retry?: RetryConfig;
  timeout?: string;
}

export interface RetryConfig {
  max_attempts: number;
  backoff: 'linear' | 'exponential';
  delay_ms: number;
}

// === DAG Types (Parser Output) ===

export interface FlowDAG {
  id: string;
  name: string;
  trigger: TriggerDefinition;
  nodes: Map<string, NodeDefinition>;
  edges: Edge[];
  variables: Record<string, any>;
  startNodeId: string;
}

export interface Edge {
  from: string;
  to: string;
  condition?: string;
}

// === Execution Types ===

export type ExecutionStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'WAITING';
export type NodeStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';

export interface Execution {
  id: string;
  flow_id: string;
  tenant_id?: string;
  status: ExecutionStatus;
  trigger_data: Record<string, any>;
  variables: Record<string, any>;
  node_states: Record<string, NodeState>;
  node_outputs: Record<string, any>;
  started_at: string;
  completed_at?: string;
  error?: { node_id: string; message: string };
}

export interface NodeState {
  node_id: string;
  status: NodeStatus;
  started_at?: string;
  completed_at?: string;
  result?: any;
  error?: string;
  retry_count: number;
}

// === Interfaces ===

export interface ExecutionContext {
  execution_id: string;
  trigger: Record<string, any>;
  variables: Record<string, any>;
  node_outputs: Record<string, any>;
}

export interface TaskHandler {
  execute(config: Record<string, any>, context: ExecutionContext): Promise<any>;
}

export interface StateStore {
  saveWorkflow(workflow: WorkflowDefinition): Promise<void>;
  getWorkflow(id: string): Promise<WorkflowDefinition | null>;
  listWorkflows(tenantId?: string): Promise<WorkflowDefinition[]>;
  deleteWorkflow(id: string): Promise<void>;

  createExecution(data: Execution): Promise<void>;
  getExecution(id: string): Promise<Execution | null>;
  listExecutions(flowId?: string, tenantId?: string): Promise<Execution[]>;
  updateNodeState(execId: string, nodeId: string, state: NodeState): Promise<void>;
  updateExecution(id: string, updates: Partial<Execution>): Promise<void>;
}

// === Express Request Extension ===

declare global {
  namespace Express {
    interface Request {
      tenantId?: string;
    }
  }
}
