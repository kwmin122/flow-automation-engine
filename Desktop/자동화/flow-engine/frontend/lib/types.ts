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

export interface Schedule {
  id: string;
  flow_id: string;
  cron: string;
  enabled: boolean;
  last_run?: string;
  next_run?: string;
}

export interface ListResponse<T> {
  data: T[];
  total: number;
}

export interface CreateResponse {
  id: string;
  status: string;
}

export interface ExecuteResponse {
  execution_id: string;
  status: string;
}
