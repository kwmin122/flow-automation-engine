import { TaskHandler, ExecutionContext } from '../types';

export class LlmHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    if (config.mock_output !== undefined) return config.mock_output;

    const provider = config.provider || 'openai';

    if (provider === 'openai') return this.callOpenAI(config);
    if (provider === 'claude') return this.callClaude(config);
    throw new Error(`Unsupported LLM provider: ${provider}`);
  }

  private async callOpenAI(config: Record<string, any>): Promise<any> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('API key not configured: OPENAI_API_KEY');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: config.model || 'gpt-4o-mini',
        messages: [
          ...(config.system ? [{ role: 'system', content: config.system }] : []),
          { role: 'user', content: config.prompt },
        ],
        temperature: config.temperature ?? 0.7,
        max_tokens: config.max_tokens ?? 1000,
      }),
    });

    const data: any = await response.json();
    return { content: data.choices?.[0]?.message?.content, usage: data.usage };
  }

  private async callClaude(config: Record<string, any>): Promise<any> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('API key not configured: ANTHROPIC_API_KEY');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.model || 'claude-sonnet-4-5-20250929',
        max_tokens: config.max_tokens ?? 1000,
        system: config.system,
        messages: [{ role: 'user', content: config.prompt }],
      }),
    });

    const data: any = await response.json();
    return { content: data.content?.[0]?.text, usage: data.usage };
  }
}
