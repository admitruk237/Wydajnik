import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DailyEntry } from './entities/daily-entry.entity';
import { EntriesService } from './entries.service';
import { EntriesController } from './entries.controller';
import { CalculationModule } from '../calculation/calculation.module';
import { SettingsModule } from '../settings/settings.module';
import { ContractSettingsModule } from '../contract-settings/contract-settings.module';
import { ScheduleModule } from '../schedule/schedule.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([DailyEntry]),
    CalculationModule,
    SettingsModule,
    ContractSettingsModule,
    ScheduleModule,
  ],
  providers: [EntriesService],
  controllers: [EntriesController],
})
export class EntriesModule {}
