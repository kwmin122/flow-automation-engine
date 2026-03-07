import * as cron from 'node-cron';

export interface Schedule {
  id: string;
  flow_id: string;
  cron: string;
  enabled: boolean;
  last_run?: string;
  next_run?: string;
}

type ExecuteFn = (flowId: string, triggerData: Record<string, any>) => Promise<string>;

export class FlowScheduler {
  private schedules = new Map<string, Schedule>();
  private tasks = new Map<string, cron.ScheduledTask>();

  constructor(private executeFn: ExecuteFn) {}

  createSchedule(flowId: string, cronExpression: string): string {
    if (!cron.validate(cronExpression)) {
      throw new Error(`Invalid cron expression: ${cronExpression}`);
    }

    const id = `sch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const schedule: Schedule = {
      id,
      flow_id: flowId,
      cron: cronExpression,
      enabled: true,
    };

    const task = cron.schedule(cronExpression, async () => {
      schedule.last_run = new Date().toISOString();
      try {
        await this.executeFn(flowId, {
          trigger_type: 'schedule',
          scheduled_at: schedule.last_run,
          schedule_id: id,
        });
      } catch (error) {
        console.error(`[SCHEDULER] Failed to execute ${flowId}:`, error);
      }
    });

    this.schedules.set(id, schedule);
    this.tasks.set(id, task);
    return id;
  }

  removeSchedule(id: string): void {
    const task = this.tasks.get(id);
    if (task) task.stop();
    this.tasks.delete(id);
    this.schedules.delete(id);
  }

  listSchedules(): Schedule[] {
    return Array.from(this.schedules.values());
  }

  getSchedule(id: string): Schedule | undefined {
    return this.schedules.get(id);
  }

  stopAll(): void {
    for (const task of this.tasks.values()) task.stop();
    this.tasks.clear();
    this.schedules.clear();
  }
}
