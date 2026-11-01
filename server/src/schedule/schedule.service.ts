import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { ScheduleDayEntity } from './entities/schedule-day.entity';
import { SaveScheduleDto, ScheduleDayDto } from './dto/save-schedule.dto';
import { ScheduleDay, ScheduleDaysResponse } from './schedule.types';
import {
  DATE_PATTERN,
  DEFAULT_LEAVE_HOURS,
    LEAVE_DAY_TYPES,
  MAX_LEAVE_HOURS,
  MONTH_PATTERN,
  SCHEDULE_ERRORS,
} from './constants/schedule.constants';
import { SettingsService } from '../settings/settings.service';
import { monthDateRange } from '../common/utils/month-range.util';

const TIME_LENGTH_WITHOUT_SECONDS = 5;

@Injectable()
export class ScheduleService {
  constructor(
    @InjectRepository(ScheduleDayEntity)
    private readonly days: Repository<ScheduleDayEntity>,
    private readonly settings: SettingsService,
  ) {}

  async getMonth(userId: string, month: string): Promise<ScheduleDaysResponse> {
    if (!MONTH_PATTERN.test(month)) {
      throw new BadRequestException(SCHEDULE_ERRORS.INVALID_MONTH);
    }
    const { start, end } = monthDateRange(month);
    return { days: await this.findRange(userId, start, end) };
  }

  async findRange(
    userId: string,
    start: string,
    end: string,
  ): Promise<ScheduleDay[]> {
    const rows = await this.days.find({
      where: { user: { id: userId }, date: Between(start, end) },
      order: { date: 'ASC' },
    });
    return rows.map((row) => this.toScheduleDay(row));
  }

  async findByDate(userId: string, date: string): Promise<ScheduleDay | null> {
    const row = await this.days.findOne({
      where: { user: { id: userId }, date },
    });
    return row ? this.toScheduleDay(row) : null;
  }

  async save(userId: string, dto: SaveScheduleDto): Promise<ScheduleDaysResponse> {
    const normalized = dto.days.map((day) => this.normalize(day));
    await this.assertLeaveAllowed(userId, normalized);

    for (const day of normalized) {
      const existing = await this.days.findOne({
        where: { user: { id: userId }, date: day.date },
      });
      const entity =
        existing ?? this.days.create({ user: { id: userId }, date: day.date });
      entity.dayType = day.dayType;
      entity.shiftStart = day.shiftStart;
      entity.shiftEnd = day.shiftEnd;
      entity.leaveHours = day.leaveHours;
      await this.days.save(entity);
    }

    const touchedMonths = [
      ...new Set(normalized.map((day) => day.date.slice(0, 7))),
    ].sort();
    const touchedDays: ScheduleDay[] = [];
    for (const month of touchedMonths) {
      const { start, end } = monthDateRange(month);
      touchedDays.push(...(await this.findRange(userId, start, end)));
    }
    return { days: touchedDays };
  }

  async remove(userId: string, date: string): Promise<void> {
    if (!DATE_PATTERN.test(date)) {
      throw new BadRequestException(SCHEDULE_ERRORS.INVALID_DATE);
    }
    await this.days.delete({ user: { id: userId }, date });
  }

  private async assertLeaveAllowed(
    userId: string,
    days: ScheduleDay[],
  ): Promise<void> {
    const leaveTypes = new Set(
      days
        .map((day) => day.dayType)
        .filter((dayType) => (LEAVE_DAY_TYPES as readonly string[]).includes(dayType)),
    );
    if (leaveTypes.size === 0) return;
    const settings = await this.settings.getForUser(userId);
    if (settings.employmentType === 'umowa_o_prace') return;
    const allowedForAgency = new Set<string>([
      ...(settings.agencyPaysVacation ? ['vacation'] : []),
      ...(settings.agencyPaysSickLeave ? ['sick'] : []),
    ]);
    if ([...leaveTypes].some((dayType) => !allowedForAgency.has(dayType))) {
      throw new BadRequestException(SCHEDULE_ERRORS.LEAVE_NOT_ENABLED);
    }
  }

  private normalize(day: ScheduleDayDto): ScheduleDay {
    const noShift = { shiftStart: null, shiftEnd: null };
    if (day.dayType === 'off' || day.dayType === 'sick') {
      return { date: day.date, dayType: day.dayType, ...noShift, leaveHours: null };
    }
    if (day.dayType === 'vacation' || day.dayType === 'childcare') {
      const leaveHours = day.leaveHours ?? DEFAULT_LEAVE_HOURS;
      if (leaveHours <= 0 || leaveHours > MAX_LEAVE_HOURS) {
        throw new BadRequestException(SCHEDULE_ERRORS.LEAVE_HOURS_OUT_OF_RANGE);
      }
      return { date: day.date, dayType: day.dayType, ...noShift, leaveHours };
    }
    if (!day.shiftStart && !day.shiftEnd) {
      return { date: day.date, dayType: 'work', ...noShift, leaveHours: null };
    }
    if (!day.shiftStart || !day.shiftEnd) {
      throw new BadRequestException(SCHEDULE_ERRORS.WORK_DAY_NEEDS_SHIFT);
    }
    if (day.shiftStart === day.shiftEnd) {
      throw new BadRequestException(SCHEDULE_ERRORS.SHIFT_BOUNDS_EQUAL);
    }
    return {
      date: day.date,
      dayType: 'work',
      shiftStart: day.shiftStart,
      shiftEnd: day.shiftEnd,
      leaveHours: null,
    };
  }

  private toScheduleDay(row: ScheduleDayEntity): ScheduleDay {
    return {
      date: row.date,
      dayType: row.dayType,
      shiftStart: row.shiftStart
        ? row.shiftStart.slice(0, TIME_LENGTH_WITHOUT_SECONDS)
        : null,
      shiftEnd: row.shiftEnd
        ? row.shiftEnd.slice(0, TIME_LENGTH_WITHOUT_SECONDS)
        : null,
      leaveHours: row.leaveHours ?? null,
    };
  }
}
