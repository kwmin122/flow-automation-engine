import { tenantMiddleware } from '../../src/server/middleware/tenant';
import { authMiddleware, registerApiKey } from '../../src/server/middleware/auth';

describe('tenantMiddleware', () => {
  it('X-Tenant-Id 헤더에서 tenantId 추출', () => {
    const req = { headers: { 'x-tenant-id': 'tenant_abc' } } as any;
    const res = {} as any;
    const next = jest.fn();
    tenantMiddleware(req, res, next);
    expect(req.tenantId).toBe('tenant_abc');
    expect(next).toHaveBeenCalled();
  });

  it('헤더 없으면 default 사용', () => {
    const req = { headers: {} } as any;
    const res = {} as any;
    const next = jest.fn();
    tenantMiddleware(req, res, next);
    expect(req.tenantId).toBe('default');
    expect(next).toHaveBeenCalled();
  });
});

describe('authMiddleware', () => {
  it('유효한 API Key → 통과 + tenantId 설정', () => {
    registerApiKey('my-key', 'tenant_test');
    const req = { headers: { 'x-api-key': 'my-key' } } as any;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    const next = jest.fn();
    authMiddleware(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(req.tenantId).toBe('tenant_test');
  });

  it('잘못된 API Key → 401', () => {
    const req = { headers: { 'x-api-key': 'wrong' } } as any;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    const next = jest.fn();
    authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('인증 헤더 없으면 → 401', () => {
    const req = { headers: {} } as any;
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() } as any;
    const next = jest.fn();
    authMiddleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('AUTH_DISABLED=true → 인증 우회', () => {
    process.env.AUTH_DISABLED = 'true';
    const req = { headers: {} } as any;
    const res = {} as any;
    const next = jest.fn();
    authMiddleware(req, res, next);
    expect(next).toHaveBeenCalled();
    delete process.env.AUTH_DISABLED;
  });
});
