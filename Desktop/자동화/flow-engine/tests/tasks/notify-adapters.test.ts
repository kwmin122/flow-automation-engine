import { ConsoleAdapter } from '../../src/tasks/adapters/console-adapter';
import { SlackAdapter } from '../../src/tasks/adapters/slack-adapter';
import { EmailAdapter } from '../../src/tasks/adapters/email-adapter';
import { NotifyHandler } from '../../src/tasks/notify';

describe('NotifyAdapters', () => {
  it('ConsoleAdapter — 항상 sent_local', async () => {
    const adapter = new ConsoleAdapter();
    const result = await adapter.send('user1', 'hello', {});
    expect(result.status).toBe('sent_local');
  });

  it('SlackAdapter — 환경변수 없으면 sent_local', async () => {
    delete process.env.SLACK_WEBHOOK_URL;
    const adapter = new SlackAdapter();
    const result = await adapter.send('#general', 'test', {});
    expect(result.status).toBe('sent_local');
  });

  it('EmailAdapter — 환경변수 없으면 sent_local', async () => {
    delete process.env.EMAIL_API_KEY;
    const adapter = new EmailAdapter();
    const result = await adapter.send('user@test.com', 'test', {});
    expect(result.status).toBe('sent_local');
  });
});

describe('NotifyHandler 리팩토링', () => {
  it('여러 채널로 동시 발송', async () => {
    const handler = new NotifyHandler();
    const ctx = { execution_id: 'e1', trigger: {}, variables: {}, node_outputs: {} };
    const result = await handler.execute({
      channels: ['console', 'slack', 'email'],
      message: 'Test notification',
      to: 'admin',
    }, ctx);
    expect(result.sent_results).toHaveLength(3);
    expect(result.failed).toHaveLength(0);
  });

  it('channels 생략 시 console 기본 사용', async () => {
    const handler = new NotifyHandler();
    const ctx = { execution_id: 'e1', trigger: {}, variables: {}, node_outputs: {} };
    const result = await handler.execute({ message: 'default' }, ctx);
    expect(result.sent_results).toHaveLength(1);
    expect(result.sent_results[0].channel).toBe('console');
  });
});
