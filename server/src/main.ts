import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { json } from 'express';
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
  // Trust the first hop only (the deploy's reverse proxy/load balancer), so
  // req.ip reflects the real client instead of the proxy — otherwise
  // @nestjs/throttler rate-limits every user behind the proxy as one IP.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cookieParser());
  app.use(json());
  app.useGlobalPipes(new ValidationPipe(validationPipeConfig));
  app.enableCors(corsConfig(config));
  await app.listen(parseInt(config.get<string>('PORT', '4000'), 10));
}
bootstrap();
