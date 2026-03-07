import { Request, Response, NextFunction } from 'express';

const API_KEYS = new Map<string, string>([
  ['test-api-key-1', 'tenant_abc'],
  ['test-api-key-2', 'tenant_xyz'],
]);

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  // 개발 모드: 인증 우회
  if (process.env.AUTH_DISABLED === 'true') {
    next();
    return;
  }

  // API Key 인증
  const apiKey = req.headers['x-api-key'] as string | undefined;
  if (apiKey) {
    const tenantId = API_KEYS.get(apiKey);
    if (tenantId) {
      req.tenantId = tenantId;
      next();
      return;
    }
    res.status(401).json({ error: 'Invalid API key' });
    return;
  }

  // Bearer Token 인증
  const authHeader = req.headers['authorization'] as string | undefined;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const payload = JSON.parse(Buffer.from(token.split('.')[1] || token, 'base64').toString());
      req.tenantId = payload.tenant_id || 'default';
      next();
      return;
    } catch {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
  }

  res.status(401).json({ error: 'Authentication required' });
}

export function registerApiKey(key: string, tenantId: string): void {
  API_KEYS.set(key, tenantId);
}
