import { ConfigService } from '@nestjs/config';
import { requiredEnv } from '../utils/required-env.util';

export interface MailConfig {
  user: string;
  appPassword: string;
}

export function mailConfig(config: ConfigService): MailConfig {
  return {
    user: requiredEnv(config, 'GMAIL_USER'),
    appPassword: requiredEnv(config, 'GMAIL_APP_PASSWORD'),
  };
}
