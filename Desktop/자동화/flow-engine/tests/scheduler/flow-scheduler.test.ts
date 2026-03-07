import { FlowScheduler } from '../../src/scheduler/flow-scheduler';

describe('FlowScheduler', () => {
  let scheduler: FlowScheduler;
  const mockExecute = jest.fn().mockResolvedValue('exec_123');

  beforeEach(() => {
    scheduler = new FlowScheduler(mockExecute);
    jest.clearAllMocks();
  });

  afterEach(() => { scheduler.stopAll(); });

  it('스케줄 생성', () => {
    const id = scheduler.createSchedule('wf1', '0 9 * * *');
    expect(id).toMatch(/^sch_/);
    const schedules = scheduler.listSchedules();
    expect(schedules).toHaveLength(1);
    expect(schedules[0].flow_id).toBe('wf1');
    expect(schedules[0].cron).toBe('0 9 * * *');
    expect(schedules[0].enabled).toBe(true);
  });

  it('스케줄 삭제', () => {
    const id = scheduler.createSchedule('wf1', '0 9 * * *');
    scheduler.removeSchedule(id);
    expect(scheduler.listSchedules()).toHaveLength(0);
  });

  it('잘못된 cron → 에러', () => {
    expect(() => scheduler.createSchedule('wf1', 'bad cron')).toThrow('Invalid cron expression');
  });

  it('스케줄 조회', () => {
    scheduler.createSchedule('wf1', '0 9 * * *');
    scheduler.createSchedule('wf2', '*/5 * * * *');
    expect(scheduler.listSchedules()).toHaveLength(2);
  });

  it('getSchedule으로 단건 조회', () => {
    const id = scheduler.createSchedule('wf1', '0 9 * * *');
    const sch = scheduler.getSchedule(id);
    expect(sch).toBeDefined();
    expect(sch!.flow_id).toBe('wf1');
  });

  it('stopAll로 전체 정리', () => {
    scheduler.createSchedule('wf1', '0 9 * * *');
    scheduler.createSchedule('wf2', '*/5 * * * *');
    scheduler.stopAll();
    expect(scheduler.listSchedules()).toHaveLength(0);
  });
});
