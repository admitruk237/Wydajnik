import { ConfigService } from '@nestjs/config';
import ms from 'ms';
import type { CookieOptions } from 'express';
import { jwtConfig } from './jwt.config';

export interface AuthCookieConfig {
  access: { name: string } & CookieOptions;
  refresh: { name: string } & CookieOptions;
}

const REFRESH_COOKIE_PATH = '/api/auth';

export function cookieConfig(configService: ConfigService): AuthCookieConfig {
  const isProd = configService.get('NODE_ENV') === 'production';
  const { accessTtl, refreshTtl } = jwtConfig(configService);
  const shared: CookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
  };

  return {
    access: { name: 'accessToken', path: '/', maxAge: ms(accessTtl), ...shared },
    refresh: { name: 'refreshToken', path: REFRESH_COOKIE_PATH, maxAge: ms(refreshTtl), ...shared },
  };
}
