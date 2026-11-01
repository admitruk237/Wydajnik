import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { ClientIpThrottlerGuard } from './common/guards/client-ip-throttler.guard';
import { buildDataSourceOptions } from './config/data-source.options';
import { CalculationModule } from './calculation/calculation.module';
import { UsersModule } from './users/users.module';
import { SettingsModule } from './settings/settings.module';
import { ContractSettingsModule } from './contract-settings/contract-settings.module';
import { EntriesModule } from './entries/entries.module';
import { ScheduleModule } from './schedule/schedule.module';
import { AuthModule } from './auth/auth.module';
import { ContactModule } from './contact/contact.module';
import { JwtAuthGuard } from './auth/guard/jwt-auth.guard';
import { DbExceptionFilter } from './common/filters/db-exception.filter';
import { TypeOrmNotFoundFilter } from './common/filters/typeorm-not-found.filter';

const GLOBAL_THROTTLE_TTL_MS = 60_000;
const GLOBAL_THROTTLE_LIMIT = 120;

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: GLOBAL_THROTTLE_TTL_MS, limit: GLOBAL_THROTTLE_LIMIT }]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => buildDataSourceOptions(config),
    }),
    CalculationModule,
    UsersModule,
    SettingsModule,
    ContractSettingsModule,
    ScheduleModule,
    EntriesModule,
    AuthModule,
    ContactModule,
  ],
  providers: [
    // Order matters: rate-limit before auth, so brute-force attempts get
    // rejected before spending time on JWT validation.
    { provide: APP_GUARD, useClass: ClientIpThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: DbExceptionFilter },
    { provide: APP_FILTER, useClass: TypeOrmNotFoundFilter },
  ],
})
export class AppModule {}
