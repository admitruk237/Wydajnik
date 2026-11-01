import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { DEFAULT_CLIENT_URL, GOOGLE_AUTH_ERROR_QUERY } from './constants/auth.constants';

@Catch()
export class GoogleAuthFailureFilter implements ExceptionFilter {
  private readonly logger = new Logger(GoogleAuthFailureFilter.name);

  constructor(private readonly config: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const reason = exception instanceof Error ? exception.message : String(exception);
    this.logger.warn(`Google sign-in failed: ${reason}`);
    const clientUrl = this.config.get<string>('CLIENT_URL', DEFAULT_CLIENT_URL);
    response.redirect(`${clientUrl}/auth/callback?${GOOGLE_AUTH_ERROR_QUERY}`);
  }
}
