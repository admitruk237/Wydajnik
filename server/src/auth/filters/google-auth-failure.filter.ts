import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';
import { primaryClientUrl } from '../../common/config/client-url.config';
import { CLIENT_AUTH_CALLBACK_PATH, GOOGLE_AUTH_ERROR_QUERY } from '../constants/auth.constants';

@Catch()
export class GoogleAuthFailureFilter implements ExceptionFilter {
  private readonly logger = new Logger(GoogleAuthFailureFilter.name);

  constructor(private readonly config: ConfigService) {}

  public catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const reason = exception instanceof Error ? exception.message : String(exception);
    this.logger.warn(`Google sign-in failed: ${reason}`);
    response.redirect(`${primaryClientUrl(this.config)}${CLIENT_AUTH_CALLBACK_PATH}?${GOOGLE_AUTH_ERROR_QUERY}`);
  }
}
