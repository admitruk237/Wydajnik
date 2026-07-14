import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { UserSettings } from '../settings/entities/user-settings.entity';
import { Threshold } from '../settings/entities/threshold.entity';
import { DailyEntry } from '../entries/entities/daily-entry.entity';

export const buildDataSourceOptions = (
  config: ConfigService,
): TypeOrmModuleOptions => {
  const isProduction = config.get<string>('NODE_ENV') === 'production';

  return {
    type: 'postgres',
    host: config.get<string>('DB_HOST', 'localhost'),
    port: parseInt(config.get<string>('DB_PORT', '5432'), 10),
    username: config.get<string>('DB_USERNAME', 'warehouse'),
    password: config.get<string>('DB_PASSWORD', 'warehouse'),
    database: config.get<string>('DB_NAME', 'warehouse'),
    entities: [User, UserSettings, Threshold, DailyEntry],
    migrations: [__dirname + '/../db/migrations/*{.ts,.js}'],
    // Local dev keeps auto-syncing the schema from entities, as before.
    // Production applies the committed migrations on boot instead, so
    // schema changes are explicit and reviewable rather than silently
    // inferred from entity changes.
    synchronize: !isProduction,
    migrationsRun: isProduction,
  };
};
