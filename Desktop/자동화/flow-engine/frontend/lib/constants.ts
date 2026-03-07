export const TRIGGER_TYPES = [
  { value: 'webhook', label: 'Webhook', color: 'sage' },
  { value: 'schedule', label: 'Schedule', color: 'sage' },
  { value: 'manual', label: 'Manual', color: 'sage' },
  { value: 'email_received', label: 'Email Received', color: 'sage' },
  { value: 'file_watch', label: 'File Watch', color: 'sage' },
] as const;

export const TASK_TYPES = [
  { value: 'api_call', label: 'API Call', color: 'orange' },
  { value: 'llm', label: 'LLM', color: 'orange' },
  { value: 'notify', label: 'Notify', color: 'orange' },
  { value: 'db_operation', label: 'DB Operation', color: 'orange' },
  { value: 'transform', label: 'Transform', color: 'orange' },
  { value: 'file_generate', label: 'File Generate', color: 'orange' },
  { value: 'code_execute', label: 'Code Execute', color: 'orange' },
  { value: 'openclaw', label: 'OpenClaw', color: 'orange' },
] as const;

export const CONTROL_TYPES = [
  { value: 'decision', label: 'Decision', color: 'purple' },
  { value: 'switch', label: 'Switch', color: 'purple' },
  { value: 'loop', label: 'Loop', color: 'purple' },
  { value: 'parallel', label: 'Parallel', color: 'purple' },
  { value: 'wait', label: 'Wait', color: 'purple' },
] as const;

export const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  QUEUED:    { bg: 'bg-gray-100', text: 'text-gray-600' },
  RUNNING:   { bg: 'bg-orange-light', text: 'text-orange' },
  COMPLETED: { bg: 'bg-sage-light', text: 'text-success-green' },
  FAILED:    { bg: 'bg-error-light', text: 'text-error-red' },
  CANCELLED: { bg: 'bg-gray-100', text: 'text-gray-500' },
  WAITING:   { bg: 'bg-purple/10', text: 'text-purple' },
};

export const TRIGGER_NODE_ID = '__trigger__';

export const NODE_COLORS = {
  trigger: { border: '#7C9082', badge: '#7C9082', label: 'TRIGGER' },
  task:    { border: '#E8A87C', badge: '#E8A87C', label: 'TASK' },
  control: { border: '#9B8EC4', badge: '#9B8EC4', label: 'CONTROL' },
} as const;
