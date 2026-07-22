import { ConfigService } from '@nestjs/config';

export interface MailConfig {
  user: string;
  appPassword: string;
}

function required(config: ConfigService, key: string): string {
  const value = config.get<string>(key);
  if (!value) {
    throw new Error(`Missing required env var ${key}`);
  }
  return value;
}

export function mailConfig(config: ConfigService): MailConfig {
  return {
    user: required(config, 'GMAIL_USER'),
    appPassword: required(config, 'GMAIL_APP_PASSWORD'),
  };
}
