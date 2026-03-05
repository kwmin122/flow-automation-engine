import { TaskHandler, ExecutionContext } from '../types';

export class NotifyHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    const { channels = [], message = '' } = config;
    const sent_results: Array<{ channel: string; status: string; message: string }> = [];

    for (const channel of channels) {
      console.log(`[NOTIFY:${channel}] ${message}`);
      sent_results.push({ channel, status: 'sent_local', message });
    }

    return { sent_results, failed: [] };
  }
}
