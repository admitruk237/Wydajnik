import { ConfigService } from '@nestjs/config';
import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { allowedClientOrigins } from './client-url.config';

const LOCAL_ORIGIN_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export function corsConfig(config: ConfigService): CorsOptions {
  const allowedOrigins = allowedClientOrigins(config);

  return {
    origin: (origin, callback) => {
      const isAllowed = !origin || allowedOrigins.includes(origin) || LOCAL_ORIGIN_PATTERN.test(origin);
      callback(isAllowed ? null : new Error('Not allowed by CORS'), isAllowed);
    },
    credentials: true,
  };
}
