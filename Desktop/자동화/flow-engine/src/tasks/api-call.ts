import { TaskHandler, ExecutionContext } from '../types';

export class ApiCallHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    const { url, method = 'GET', headers = {}, body } = config;

    if (config.mock_output !== undefined) {
      return config.mock_output;
    }

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });

    const contentType = response.headers.get('content-type') || '';
    const responseBody = contentType.includes('json')
      ? await response.json()
      : await response.text();

    return {
      status_code: response.status,
      body: responseBody,
      headers: Object.fromEntries(response.headers.entries()),
    };
  }
}
