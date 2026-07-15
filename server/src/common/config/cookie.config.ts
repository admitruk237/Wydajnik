import { ConfigService } from '@nestjs/config';
import ms from 'ms';
import type { CookieOptions } from 'express';
import { jwtConfig } from './jwt.config';

export interface AuthCookieConfig {
  access: { name: string } & CookieOptions;
  refresh: { name: string } & CookieOptions;
}

// SameSite=None requires Secure, which requires HTTPS — only production
// (which is always served over HTTPS) uses it. Dev stays on plain
// http://localhost, so it uses Lax + non-secure instead.
export function cookieConfig(configService: ConfigService): AuthCookieConfig {
  const isProd = configService.get('NODE_ENV') === 'production';
  const { accessTtl, refreshTtl } = jwtConfig(configService);
  const shared: CookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  };

  return {
    access: { name: 'accessToken', path: '/', maxAge: ms(accessTtl as ms.StringValue), ...shared },
    refresh: { name: 'refreshToken', path: '/auth', maxAge: ms(refreshTtl as ms.StringValue), ...shared },
  };
}
