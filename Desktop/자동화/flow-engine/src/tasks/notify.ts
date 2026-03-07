import { TaskHandler, ExecutionContext } from '../types';
import { NotifyAdapter, ConsoleAdapter } from './adapters/console-adapter';
import { SlackAdapter } from './adapters/slack-adapter';
import { EmailAdapter } from './adapters/email-adapter';

export class NotifyHandler implements TaskHandler {
  private adapters: Map<string, NotifyAdapter>;

  constructor() {
    this.adapters = new Map([
      ['console', new ConsoleAdapter()],
      ['slack', new SlackAdapter()],
      ['email', new EmailAdapter()],
    ]);
  }

  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    const channels: string[] = config.channels || ['console'];
    const message = config.message || '';
    const to = config.to || '';
    const sent_results: Array<{ channel: string; status: string }> = [];
    const failed: Array<{ channel: string; error: string }> = [];

    for (const channel of channels) {
      const adapter = this.adapters.get(channel) || this.adapters.get('console')!;
      try {
        const result = await adapter.send(to, message, config);
        sent_results.push({ channel, status: result.status });
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        failed.push({ channel, error: msg });
      }
    }

    return { sent_results, failed };
  }
}
