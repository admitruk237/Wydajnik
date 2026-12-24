import { ConfigService } from '@nestjs/config';
import type { StringValue } from 'ms';
import { requiredEnv } from '../utils/required-env.util';

export interface JwtConfig {
  accessSecret: string;
  accessTtl: StringValue;
  refreshSecret: string;
  refreshTtl: StringValue;
}

export function jwtConfig(config: ConfigService): JwtConfig {
  return {
    accessSecret: requiredEnv(config, 'JWT_ACCESS_SECRET'),
    accessTtl: config.get<StringValue>('JWT_ACCESS_TTL', '900s'),
    refreshSecret: requiredEnv(config, 'JWT_REFRESH_SECRET'),
    refreshTtl: config.get<StringValue>('JWT_REFRESH_TTL', '7d'),
  };
}
