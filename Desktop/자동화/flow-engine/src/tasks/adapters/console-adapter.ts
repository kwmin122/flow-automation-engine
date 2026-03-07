export interface NotifyAdapter {
  send(to: string, message: string, config: Record<string, any>): Promise<{ status: string }>;
}

export class ConsoleAdapter implements NotifyAdapter {
  async send(to: string, message: string, config: Record<string, any>): Promise<{ status: string }> {
    console.log(`[NOTIFY:console] to=${to} | ${message}`);
    return { status: 'sent_local' };
  }
}
