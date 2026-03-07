import { TaskHandler, ExecutionContext } from '../types';
import { ApiCallHandler } from './api-call';
import { NotifyHandler } from './notify';
import { TransformHandler } from './transform';
import { LlmHandler } from './llm';
import { DbOperationHandler } from './db-operation';

export class TaskRunner {
  private handlers: Map<string, TaskHandler> = new Map();

  constructor() {
    this.handlers.set('api_call', new ApiCallHandler());
    this.handlers.set('notify', new NotifyHandler());
    this.handlers.set('transform', new TransformHandler());
    this.handlers.set('llm', new LlmHandler());
    this.handlers.set('db_operation', new DbOperationHandler());
  }

  async run(taskType: string, config: Record<string, any>, context: ExecutionContext): Promise<any> {
    const handler = this.handlers.get(taskType);
    if (!handler) {
      throw new Error(`Unknown task type: ${taskType}`);
    }
    return handler.execute(config, context);
  }

  registerHandler(taskType: string, handler: TaskHandler): void {
    this.handlers.set(taskType, handler);
  }

  getHandlers(): Record<string, TaskHandler> {
    return Object.fromEntries(this.handlers);
  }
}
