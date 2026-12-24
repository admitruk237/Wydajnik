import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { monthDateRange, monthOf } from '../../common/utils/month.util';
import type { UserSettings } from '../../settings/entities/user-settings.entity';
import { SettingsService } from '../../settings/services/settings.service';
import { SCHEDULE_ERRORS } from '../constants/schedule.constants';
import type { SaveScheduleBody, ScheduleDaysResponse } from '../dto';
import { ScheduleDayEntity } from '../entities/schedule-day.entity';
import type { LeaveDayType, ScheduleDay, ScheduleDayType } from '../types/schedule.types';
import { normalizeScheduleDay } from '../utils/normalize-schedule-day.util';
import { toScheduleDay } from '../utils/to-schedule-day.util';

@Injectable()
export class ScheduleService {
  constructor(
    @InjectRepository(ScheduleDayEntity) private readonly days: Repository<ScheduleDayEntity>,
    private readonly settingsService: SettingsService,
  ) {}

  public async getMonth(userId: string, month: string): Promise<ScheduleDaysResponse> {
    return { days: await this.findMonth(userId, month) };
  }

  public async findRange(userId: string, start: string, end: string): Promise<ScheduleDay[]> {
    const entities = await this.days.find({
      where: { user: { id: userId }, date: Between(start, end) },
      order: { date: 'ASC' },
    });
    return entities.map(toScheduleDay);
  }

  public async findByDate(userId: string, date: string): Promise<ScheduleDay | null> {
    const entity = await this.findEntity(userId, date);
    return entity && toScheduleDay(entity);
  }

  public async save(userId: string, body: SaveScheduleBody): Promise<ScheduleDaysResponse> {
    const days = body.days.map(normalizeScheduleDay);
    await this.assertLeaveAllowed(userId, days);
    for (const day of days) {
      await this.upsertDay(userId, day);
    }
    return { days: await this.findTouchedMonths(userId, days) };
  }

  public async remove(userId: string, date: string): Promise<void> {
    await this.days.delete({ user: { id: userId }, date });
  }

  private findMonth(userId: string, month: string): Promise<ScheduleDay[]> {
    const { start, end } = monthDateRange(month);
    return this.findRange(userId, start, end);
  }

  private findEntity(userId: string, date: string): Promise<ScheduleDayEntity | null> {
    return this.days.findOne({ where: { user: { id: userId }, date } });
  }

  private async upsertDay(userId: string, day: ScheduleDay): Promise<void> {
    const existing = await this.findEntity(userId, day.date);
    const entity = existing ?? this.days.create({ user: { id: userId }, date: day.date });
    await this.days.save(Object.assign(entity, day));
  }

  private async findTouchedMonths(userId: string, days: ScheduleDay[]): Promise<ScheduleDay[]> {
    const months = [...new Set(days.map(({ date }) => monthOf(date)))].sort();
    const daysByMonth = await Promise.all(months.map((month) => this.findMonth(userId, month)));
    return daysByMonth.flat();
  }

  private async assertLeaveAllowed(userId: string, days: ScheduleDay[]): Promise<void> {
    const requestedLeave = days
      .flatMap(({ dayType, partialLeaveType }) => [dayType, partialLeaveType])
      .filter((type): type is LeaveDayType => this.isLeave(type));
    if (!requestedLeave.length) return;

    const settings = await this.settingsService.getForUser(userId);
    if (!requestedLeave.every((leaveType) => this.isLeavePaid(leaveType, settings))) {
      throw new BadRequestException(SCHEDULE_ERRORS.LEAVE_NOT_ENABLED);
    }
  }

  private isLeave(type: ScheduleDayType | null): boolean {
    return type !== null && type !== 'work' && type !== 'off';
  }

  private isLeavePaid(leaveType: LeaveDayType, settings: UserSettings): boolean {
    if (settings.employmentType === 'umowa_o_prace') return true;
    if (leaveType === 'vacation') return settings.agencyPaysVacation;
    return leaveType === 'sick' && settings.agencyPaysSickLeave;
  }
}
