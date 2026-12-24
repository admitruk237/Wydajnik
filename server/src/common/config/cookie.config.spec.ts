import { ConfigService } from '@nestjs/config';
import { mockOf } from '../testing/mock-of';
import { cookieConfig } from './cookie.config';

describe('cookieConfig', () => {
  function makeConfig(values: Record<string, string>): ConfigService {
    return mockOf<ConfigService>({ get: (key: string, fallback?: string) => values[key] ?? fallback });
  }

  const requiredSecrets = {
    JWT_ACCESS_SECRET: 'access-secret',
    JWT_REFRESH_SECRET: 'refresh-secret',
  };

  it('uses SameSite=Lax and non-secure cookies in dev', () => {
    const config = makeConfig({ ...requiredSecrets });
    const result = cookieConfig(config);
    expect(result.access.secure).toBe(false);
    expect(result.access.sameSite).toBe('lax');
    expect(result.refresh.secure).toBe(false);
    expect(result.refresh.sameSite).toBe('lax');
  });

  it('uses SameSite=Lax and secure cookies in production', () => {
    const config = makeConfig({ ...requiredSecrets, NODE_ENV: 'production' });
    const result = cookieConfig(config);
    expect(result.access.secure).toBe(true);
    expect(result.access.sameSite).toBe('lax');
    expect(result.refresh.secure).toBe(true);
    expect(result.refresh.sameSite).toBe('lax');
  });

  it('derives maxAge in milliseconds from the JWT TTL env vars', () => {
    const config = makeConfig({
      ...requiredSecrets,
      JWT_ACCESS_TTL: '15m',
      JWT_REFRESH_TTL: '1d',
    });
    const result = cookieConfig(config);
    expect(result.access.maxAge).toBe(15 * 60 * 1000);
    expect(result.refresh.maxAge).toBe(24 * 60 * 60 * 1000);
  });

  it('scopes the access cookie to / and the refresh cookie to /api/auth', () => {
    const config = makeConfig({ ...requiredSecrets });
    const result = cookieConfig(config);
    expect(result.access.path).toBe('/');
    expect(result.refresh.path).toBe('/api/auth');
  });

  it('names the cookies accessToken and refreshToken, both httpOnly', () => {
    const config = makeConfig({ ...requiredSecrets });
    const result = cookieConfig(config);
    expect(result.access.name).toBe('accessToken');
    expect(result.access.httpOnly).toBe(true);
    expect(result.refresh.name).toBe('refreshToken');
    expect(result.refresh.httpOnly).toBe(true);
  });
});
