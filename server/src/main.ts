import 'dotenv/config';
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
import { disableResponseCache } from './common/middleware/disable-response-cache.middleware';

const TRUSTED_PROXY_HOPS = 1;
const DEFAULT_PORT = '4000';
const LISTEN_HOST = '0.0.0.0';

function configureJsonOnlyApp(app: NestExpressApplication, config: ConfigService): void {
  app.set('etag', false);
  app.use(disableResponseCache);
  app.set('trust proxy', TRUSTED_PROXY_HOPS);
  app.use(helmet());
  app.use(cookieParser());
  app.use(json());
  app.useGlobalPipes(new ValidationPipe(validationPipeConfig));
  app.enableCors(corsConfig(config));
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  const config = app.get(ConfigService);
  configureJsonOnlyApp(app, config);
  await app.listen(parseInt(config.get<string>('PORT', DEFAULT_PORT), 10), LISTEN_HOST);
}

void bootstrap();
