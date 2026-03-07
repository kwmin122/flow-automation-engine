import { NotifyAdapter } from './console-adapter';

export class SlackAdapter implements NotifyAdapter {
  async send(to: string, message: string, config: Record<string, any>): Promise<{ status: string }> {
    const webhookUrl = process.env.SLACK_WEBHOOK_URL;
    if (!webhookUrl) {
      console.log(`[NOTIFY:slack:mock] to=${to} | ${message}`);
      return { status: 'sent_local' };
    }

    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: message, channel: to }),
    });

    return { status: response.ok ? 'sent' : 'failed' };
  }
}
