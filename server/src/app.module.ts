import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule } from '@nestjs/throttler';
import { GLOBAL_THROTTLE } from './common/constants/throttle.constants';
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
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { DbExceptionFilter } from './common/filters/db-exception.filter';
import { TypeOrmNotFoundFilter } from './common/filters/typeorm-not-found.filter';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([GLOBAL_THROTTLE]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: buildDataSourceOptions,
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
    { provide: APP_GUARD, useClass: ClientIpThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: DbExceptionFilter },
    { provide: APP_FILTER, useClass: TypeOrmNotFoundFilter },
  ],
})
export class AppModule {}
