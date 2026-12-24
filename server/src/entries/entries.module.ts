import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CalculationModule } from '../calculation/calculation.module';
import { ContractSettingsModule } from '../contract-settings/contract-settings.module';
import { ScheduleModule } from '../schedule/schedule.module';
import { SettingsModule } from '../settings/settings.module';
import { EntriesController } from './controller/entries.controller';
import { DailyEntry } from './entities/daily-entry.entity';
import { EntriesRepository } from './repository/entries.repository';
import { DayOffWorkService } from './services/day-off-work.service';
import { DerivedEntriesService } from './services/derived-entries.service';
import { EntriesService } from './services/entries.service';
import { LeaveSummaryService } from './services/leave-summary.service';
import { MonthSummaryService } from './services/month-summary.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([DailyEntry]),
    CalculationModule,
    SettingsModule,
    ContractSettingsModule,
    ScheduleModule,
  ],
  providers: [
    EntriesRepository,
    DerivedEntriesService,
    DayOffWorkService,
    LeaveSummaryService,
    MonthSummaryService,
    EntriesService,
  ],
  controllers: [EntriesController],
})
export class EntriesModule {}
