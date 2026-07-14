import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { UserSettings } from '../settings/entities/user-settings.entity';
import { Threshold } from '../settings/entities/threshold.entity';
import { DailyEntry } from '../entries/entities/daily-entry.entity';

export const buildDataSourceOptions = (
  config: ConfigService,
): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: config.get<string>('DB_HOST', 'localhost'),
  port: parseInt(config.get<string>('DB_PORT', '5432'), 10),
  username: config.get<string>('DB_USERNAME', 'warehouse'),
  password: config.get<string>('DB_PASSWORD', 'warehouse'),
  database: config.get<string>('DB_NAME', 'warehouse'),
  entities: [User, UserSettings, Threshold, DailyEntry],
  synchronize: true, // dev only; replace with migrations for prod
});
