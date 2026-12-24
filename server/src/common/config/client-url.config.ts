import { ConfigService } from '@nestjs/config';

const DEFAULT_CLIENT_URL = 'http://localhost:3000';

export function allowedClientOrigins(config: ConfigService): string[] {
  return config
    .get<string>('CLIENT_URL', DEFAULT_CLIENT_URL)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function primaryClientUrl(config: ConfigService): string {
  return allowedClientOrigins(config)[0] ?? DEFAULT_CLIENT_URL;
}
