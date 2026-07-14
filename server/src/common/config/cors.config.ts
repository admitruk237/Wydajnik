import { ConfigService } from '@nestjs/config';
import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

// CLIENT_URL may hold a comma-separated list of allowed origins. Any
// localhost/127.0.0.1 origin is also allowed so the frontend can run on any
// dev port without a CORS error.
export function corsConfig(configService: ConfigService): CorsOptions {
  const allowedOrigins = (
    configService.get<string>('CLIENT_URL', 'http://localhost:3000') ?? ''
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  return {
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  };
}
