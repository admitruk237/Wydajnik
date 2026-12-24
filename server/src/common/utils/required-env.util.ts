import { ConfigService } from '@nestjs/config';

export function requiredEnv(config: ConfigService, key: string): string {
  const value = config.get<string>(key);
  if (!value) {
    throw new Error(`Missing required env var ${key}`);
  }
  return value;
}
