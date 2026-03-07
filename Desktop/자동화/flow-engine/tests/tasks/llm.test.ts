import { LlmHandler } from '../../src/tasks/llm';

const ctx = { execution_id: 'e1', trigger: {}, variables: {}, node_outputs: {} };

describe('LlmHandler', () => {
  it('mock_output → 즉시 반환', async () => {
    const handler = new LlmHandler();
    const result = await handler.execute({
      provider: 'openai', model: 'gpt-4o-mini',
      prompt: 'test', mock_output: { analysis: 'mocked' },
    }, ctx);
    expect(result).toEqual({ analysis: 'mocked' });
  });

  it('API 키 없으면 에러', async () => {
    const handler = new LlmHandler();
    delete process.env.OPENAI_API_KEY;
    await expect(handler.execute({
      provider: 'openai', model: 'gpt-4o-mini', prompt: 'test',
    }, ctx)).rejects.toThrow('API key not configured');
  });

  it('Claude API 키 없으면 에러', async () => {
    const handler = new LlmHandler();
    delete process.env.ANTHROPIC_API_KEY;
    await expect(handler.execute({
      provider: 'claude', prompt: 'test',
    }, ctx)).rejects.toThrow('API key not configured');
  });

  it('지원하지 않는 provider → 에러', async () => {
    const handler = new LlmHandler();
    await expect(handler.execute({
      provider: 'unknown', prompt: 'test',
    }, ctx)).rejects.toThrow('Unsupported LLM provider');
  });
});
