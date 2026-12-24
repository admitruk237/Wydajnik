import type { Request } from 'express';
import { mockOf } from '../testing/mock-of';
import { CLIENT_IP_HEADER, PROXY_SECRET_HEADER, resolveClientIp } from './client-ip.util';

function buildRequest(headers: Record<string, string>, ip = '10.0.0.1'): Request {
  return mockOf<Request>({ headers, ip });
}

describe('resolveClientIp', () => {
  const secret = 'shared-secret';

  it('uses the visitor IP forwarded by our proxy when the secret matches', () => {
    const req = buildRequest({ [CLIENT_IP_HEADER]: '203.0.113.7', [PROXY_SECRET_HEADER]: secret });
    expect(resolveClientIp(req, secret)).toBe('203.0.113.7');
  });

  it('ignores a forwarded IP sent without the secret', () => {
    const req = buildRequest({ [CLIENT_IP_HEADER]: '203.0.113.7' });
    expect(resolveClientIp(req, secret)).toBe('10.0.0.1');
  });

  it('ignores a forwarded IP sent with a wrong secret', () => {
    const req = buildRequest({ [CLIENT_IP_HEADER]: '203.0.113.7', [PROXY_SECRET_HEADER]: 'guess' });
    expect(resolveClientIp(req, secret)).toBe('10.0.0.1');
  });

  it('falls back to the socket IP when no proxy secret is configured', () => {
    const req = buildRequest({ [CLIENT_IP_HEADER]: '203.0.113.7', [PROXY_SECRET_HEADER]: secret });
    expect(resolveClientIp(req, undefined)).toBe('10.0.0.1');
  });
});
