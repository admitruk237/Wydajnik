import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DATABASE_ENTITIES } from '../db/database-entities';

export function buildDataSourceOptions(config: ConfigService): TypeOrmModuleOptions {
  const isDevelopment = config.get<string>('NODE_ENV', 'development') === 'development';

  return {
    type: 'postgres',
    url: config.get<string>('DATABASE_URL'),
    host: config.get<string>('DB_HOST', 'localhost'),
    port: parseInt(config.get<string>('DB_PORT', '5432'), 10),
    username: config.get<string>('DB_USERNAME', 'warehouse'),
    password: config.get<string>('DB_PASSWORD', 'warehouse'),
    database: config.get<string>('DB_NAME', 'warehouse'),
    entities: DATABASE_ENTITIES,
    migrations: [__dirname + '/../db/migrations/*{.ts,.js}'],
    synchronize: isDevelopment,
    migrationsRun: !isDevelopment,
  };
}
