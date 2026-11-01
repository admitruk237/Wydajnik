import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { UserSettings } from '../settings/entities/user-settings.entity';
import { Threshold } from '../settings/entities/threshold.entity';
import { DailyEntry } from '../entries/entities/daily-entry.entity';
import { ContractSettings } from '../contract-settings/entities/contract-settings.entity';
import { AkordThreshold } from '../contract-settings/entities/akord-threshold.entity';
import { ScheduleDayEntity } from '../schedule/entities/schedule-day.entity';
import { CustomBonus } from '../contract-settings/entities/custom-bonus.entity';

export const buildDataSourceOptions = (
  config: ConfigService,
): TypeOrmModuleOptions => {
  // Safe-by-default: only sync from entities when NODE_ENV is explicitly
  // "development" (or unset, matching this project's local .env). Any other
  // value — "production", "staging", a typo, or a host that sets NODE_ENV
  // without this project's convention in mind — runs migrations instead of
  // synchronize. Inverting this (checking for "production" specifically)
  // would silently fall back to schema-mutating synchronize on any deploy
  // that doesn't set NODE_ENV to exactly that string.
  const isDevelopment = config.get<string>('NODE_ENV', 'development') === 'development';

  return {
    type: 'postgres',
    url: config.get<string>('DATABASE_URL'),
    host: config.get<string>('DB_HOST', 'localhost'),
    port: parseInt(config.get<string>('DB_PORT', '5432'), 10),
    username: config.get<string>('DB_USERNAME', 'warehouse'),
    password: config.get<string>('DB_PASSWORD', 'warehouse'),
    database: config.get<string>('DB_NAME', 'warehouse'),
    entities: [
      User,
      UserSettings,
      Threshold,
      DailyEntry,
      ContractSettings,
      AkordThreshold,
      CustomBonus,
      ScheduleDayEntity,
    ],
    migrations: [__dirname + '/../db/migrations/*{.ts,.js}'],
    synchronize: isDevelopment,
    migrationsRun: !isDevelopment,
  };
};
