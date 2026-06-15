import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { buildDataSourceOptions } from './config/data-source.options';
import { CalculationModule } from './calculation/calculation.module';
import { UsersModule } from './users/users.module';
import { SettingsModule } from './settings/settings.module';
import { EntriesModule } from './entries/entries.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => buildDataSourceOptions(config),
    }),
    CalculationModule,
    UsersModule,
    SettingsModule,
    EntriesModule,
    AuthModule,
  ],
})
export class AppModule {}
