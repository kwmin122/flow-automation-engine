import express, { Request, Response } from 'express';
import { FlowParser } from '../core/parser';
import { FlowExecutor } from '../core/executor';
import { MemoryStore } from '../state/memory-store';
import { TaskRunner } from '../tasks/task-runner';
import { WorkflowDefinition } from '../types';
import { tenantMiddleware } from './middleware/tenant';
import { authMiddleware } from './middleware/auth';
import { FlowScheduler } from '../scheduler/flow-scheduler';

export function createApp() {
  const app = express();
  app.use(express.json());

  const store = new MemoryStore();
  const parser = new FlowParser();
  const taskRunner = new TaskRunner();
  const executor = new FlowExecutor(store, taskRunner.getHandlers());

  // === Scheduler ===
  const scheduler = new FlowScheduler(async (flowId, triggerData) => {
    const workflow = await store.getWorkflow(flowId);
    if (!workflow) throw new Error(`Workflow not found: ${flowId}`);
    const dag = parser.parse(workflow);
    return executor.execute(dag, triggerData);
  });

  // === Health Check (no auth) ===
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  // === Auth + Multi-tenant Middleware ===
  app.use('/flows', authMiddleware, tenantMiddleware);
  app.use('/executions', authMiddleware, tenantMiddleware);
  app.use('/schedules', authMiddleware, tenantMiddleware);

  // === Workflow CRUD ===

  app.post('/flows', async (req: Request, res: Response): Promise<void> => {
    try {
      const workflow = req.body as WorkflowDefinition;
      workflow.tenant_id = req.tenantId;
      parser.parse(workflow); // validate
      await store.saveWorkflow(workflow);
      res.status(201).json({ id: workflow.id, status: 'created' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      res.status(400).json({ error: msg });
    }
  });

  app.get('/flows', async (req: Request, res: Response): Promise<void> => {
    const flows = await store.listWorkflows(req.tenantId);
    res.json({ data: flows, total: flows.length });
  });

  app.get('/flows/:id', async (req: Request, res: Response): Promise<void> => {
    const flow = await store.getWorkflow(req.params.id as string);
    if (!flow) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json(flow);
  });

  app.delete('/flows/:id', async (req: Request, res: Response): Promise<void> => {
    await store.deleteWorkflow(req.params.id as string);
    res.json({ status: 'deleted' });
  });

  // === Execution ===

  app.post('/flows/:id/execute', async (req: Request, res: Response): Promise<void> => {
    try {
      const workflow = await store.getWorkflow(req.params.id as string);
      if (!workflow) {
        res.status(404).json({ error: 'Workflow not found' });
        return;
      }

      const dag = parser.parse(workflow);
      const execId = await executor.execute(dag, req.body || {});

      res.status(202).json({ execution_id: execId, status: 'QUEUED' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/executions', async (req: Request, res: Response): Promise<void> => {
    const flowId = req.query.flow_id as string | undefined;
    const executions = await store.listExecutions(flowId, req.tenantId);
    res.json({ data: executions, total: executions.length });
  });

  app.get('/executions/:id', async (req: Request, res: Response): Promise<void> => {
    const exec = await store.getExecution(req.params.id as string);
    if (!exec) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json(exec);
  });

  // === Schedules ===

  app.post('/schedules', async (req: Request, res: Response): Promise<void> => {
    try {
      const { flow_id, cron: cronExpr } = req.body;
      const id = scheduler.createSchedule(flow_id, cronExpr);
      res.status(201).json({ id, status: 'created' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      res.status(400).json({ error: msg });
    }
  });

  app.get('/schedules', async (_req: Request, res: Response): Promise<void> => {
    res.json({ data: scheduler.listSchedules() });
  });

  app.delete('/schedules/:id', async (req: Request, res: Response): Promise<void> => {
    scheduler.removeSchedule(req.params.id as string);
    res.json({ status: 'deleted' });
  });

  // === Webhook Trigger ===

  app.post('/webhooks/:webhookId', async (req: Request, res: Response): Promise<void> => {
    try {
      const flows = await store.listWorkflows();
      const flow = flows.find(f =>
        f.trigger.type === 'webhook' &&
        f.trigger.config.path === `/${req.params.webhookId as string}`
      );

      if (!flow) {
        res.status(404).json({ error: 'No workflow for this webhook' });
        return;
      }

      const dag = parser.parse(flow);
      const execId = await executor.execute(dag, {
        ...req.body,
        webhook_meta: {
          headers: req.headers,
          query: req.query,
          received_at: new Date().toISOString(),
        },
      });

      res.status(202).json({ execution_id: execId, status: 'QUEUED' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({ error: msg });
    }
  });

  return app;
}
