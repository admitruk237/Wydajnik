import type { Request } from 'express';
import { isSameSecret } from './safe-equal.util';

export const CLIENT_IP_HEADER = 'x-wydajnik-client-ip';
export const PROXY_SECRET_HEADER = 'x-wydajnik-proxy-secret';

function headerValue(req: Request, name: string): string | undefined {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

export function resolveClientIp(req: Request, proxySecret: string | undefined): string {
  const providedSecret = headerValue(req, PROXY_SECRET_HEADER);
  const forwardedIp = headerValue(req, CLIENT_IP_HEADER)?.trim();
  if (proxySecret && providedSecret && forwardedIp && isSameSecret(proxySecret, providedSecret)) {
    return forwardedIp;
  }
  return req.ip ?? '';
}
