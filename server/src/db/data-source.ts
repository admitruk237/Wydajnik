import 'dotenv/config';
import { DataSource } from 'typeorm';
import { DATABASE_ENTITIES } from './database-entities';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '5432', 10),
  username: process.env.DB_USERNAME ?? 'warehouse',
  password: process.env.DB_PASSWORD ?? 'warehouse',
  database: process.env.DB_NAME ?? 'warehouse',
  entities: DATABASE_ENTITIES,
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
});
