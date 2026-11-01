import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleDayEntity } from './entities/schedule-day.entity';
import { ScheduleService } from './schedule.service';
import { SettingsModule } from '../settings/settings.module';
import { ScheduleController } from './schedule.controller';

@Module({
  imports: [TypeOrmModule.forFeature([ScheduleDayEntity]), SettingsModule],
  providers: [ScheduleService],
  controllers: [ScheduleController],
  exports: [ScheduleService],
})
export class ScheduleModule {}
