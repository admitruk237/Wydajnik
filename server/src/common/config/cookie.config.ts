import { ConfigService } from '@nestjs/config';
import ms from 'ms';
import type { CookieOptions } from 'express';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '../constants/auth-cookies.constants';
import { jwtConfig } from './jwt.config';

type NamedCookieOptions = { name: string } & CookieOptions;

export interface AuthCookieConfig {
  access: NamedCookieOptions;
  refresh: NamedCookieOptions;
}

const REFRESH_COOKIE_PATH = '/api/auth';

export function cookieConfig(config: ConfigService): AuthCookieConfig {
  const { accessTtl, refreshTtl } = jwtConfig(config);
  const shared: CookieOptions = {
    httpOnly: true,
    secure: config.get<string>('NODE_ENV') === 'production',
    sameSite: 'lax',
  };

  return {
    access: { name: ACCESS_TOKEN_COOKIE, path: '/', maxAge: ms(accessTtl), ...shared },
    refresh: { name: REFRESH_TOKEN_COOKIE, path: REFRESH_COOKIE_PATH, maxAge: ms(refreshTtl), ...shared },
  };
}
