import { NotifyAdapter } from './console-adapter';

export class EmailAdapter implements NotifyAdapter {
  async send(to: string, message: string, config: Record<string, any>): Promise<{ status: string }> {
    const apiKey = process.env.EMAIL_API_KEY;
    if (!apiKey) {
      console.log(`[NOTIFY:email:mock] to=${to} | ${message}`);
      return { status: 'sent_local' };
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        from: config.from || 'noreply@flow-engine.com',
        to,
        subject: config.subject || 'Flow Engine Notification',
        text: message,
      }),
    });

    return { status: response.ok ? 'sent' : 'failed' };
  }
}
