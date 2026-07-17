import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DailyEntry } from './entities/daily-entry.entity';
import { EntriesService } from './entries.service';
import { EntriesController } from './entries.controller';
import { CalculationModule } from '../calculation/calculation.module';
import { SettingsModule } from '../settings/settings.module';
import { ContractSettingsModule } from '../contract-settings/contract-settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([DailyEntry]),
    CalculationModule,
    SettingsModule,
    ContractSettingsModule,
  ],
  providers: [EntriesService],
  controllers: [EntriesController],
})
export class EntriesModule {}
