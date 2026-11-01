import { ConfigService } from '@nestjs/config';
import type { StringValue } from 'ms';

export interface JwtConfig {
  accessSecret: string;
  accessTtl: StringValue;
  refreshSecret: string;
  refreshTtl: StringValue;
}

function required(config: ConfigService, key: string): string {
  const value = config.get<string>(key);
  if (!value) {
    throw new Error(`Missing required env var ${key}`);
  }
  return value;
}

export function jwtConfig(config: ConfigService): JwtConfig {
  return {
    accessSecret: required(config, 'JWT_ACCESS_SECRET'),
    accessTtl: config.get<StringValue>('JWT_ACCESS_TTL', '900s'),
    refreshSecret: required(config, 'JWT_REFRESH_SECRET'),
    refreshTtl: config.get<StringValue>('JWT_REFRESH_TTL', '7d'),
  };
}
