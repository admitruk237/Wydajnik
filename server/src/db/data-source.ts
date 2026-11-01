import 'dotenv/config';
import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { UserSettings } from '../settings/entities/user-settings.entity';
import { Threshold } from '../settings/entities/threshold.entity';
import { DailyEntry } from '../entries/entities/daily-entry.entity';
import { ContractSettings } from '../contract-settings/entities/contract-settings.entity';
import { AkordThreshold } from '../contract-settings/entities/akord-threshold.entity';
import { CustomBonus } from '../contract-settings/entities/custom-bonus.entity';
import { ScheduleDayEntity } from '../schedule/entities/schedule-day.entity';

// CLI-only DataSource for `typeorm-ts-node-commonjs migration:*` commands.
// The running app uses config/data-source.options.ts (via ConfigService)
// instead — this file exists purely so the TypeORM CLI has a plain
// DataSource to connect with outside of Nest's DI container.
export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USERNAME ?? 'warehouse',
  password: process.env.DB_PASSWORD ?? 'warehouse',
  database: process.env.DB_NAME ?? 'warehouse',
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
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
});
