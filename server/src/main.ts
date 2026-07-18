// Load .env before AppModule (and its imports, e.g. AuthModule) are required —
// AuthModule reads process.env.GOOGLE_CLIENT_ID at module-evaluation time to
// decide whether to register GoogleStrategy, which runs before
// ConfigModule.forRoot() would otherwise populate it.
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { json } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { AppModule } from './app.module';
import { corsConfig } from './common/config/cors.config';
import { validationPipeConfig } from './common/config/validation-pipe.config';

async function bootstrap() {
  // Disable Nest's default body parsers (which include `urlencoded`) so that
  // only `application/json` bodies are ever parsed. Mutating endpoints rely
  // on this to force a CORS preflight (a "simple request" with a
  // urlencoded/multipart body would skip it and open a login-CSRF hole).
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  const config = app.get(ConfigService);
  // Every response here is per-session (cookie-authenticated) and can change
  // between requests to the same URL (e.g. GET /users/me after completing
  // onboarding) — disable Express's default ETag so the browser never serves
  // a stale cached body via a 304, and tell it not to cache at all.
  app.set('etag', false);
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  // Trust the first hop only (the deploy's reverse proxy/load balancer), so
  // req.ip reflects the real client instead of the proxy — otherwise
  // @nestjs/throttler rate-limits every user behind the proxy as one IP.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cookieParser());
  app.use(json());
  app.useGlobalPipes(new ValidationPipe(validationPipeConfig));
  app.enableCors(corsConfig(config));
  const port = parseInt(config.get<string>('PORT', '4000'), 10);
  await app.listen(port, '0.0.0.0');
}
bootstrap();
