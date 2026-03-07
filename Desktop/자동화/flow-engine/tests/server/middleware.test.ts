import { tenantMiddleware } from '../../src/server/middleware/tenant';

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
