import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { ScheduleDayEntity } from './entities/schedule-day.entity';
import { SaveScheduleDto, ScheduleDayDto } from './dto/save-schedule.dto';
import { ScheduleDay, ScheduleDaysResponse } from './schedule.types';
import {
  DATE_PATTERN,
  DEFAULT_LEAVE_HOURS,
  HOURLY_LEAVE_DAY_TYPES,
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
    LEAVE_DAY_TYPES,
  MAX_LEAVE_HOURS,
  MONTH_PATTERN,
  SCHEDULE_ERRORS,
} from './constants/schedule.constants';
import { SettingsService } from '../settings/settings.service';
import { monthDateRange } from '../common/utils/month-range.util';

const NO_PARTIAL_LEAVE = {
  partialLeaveType: null,
  partialLeaveStart: null,
  partialLeaveEnd: null,
};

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
      entity.partialLeaveType = day.partialLeaveType;
      entity.partialLeaveStart = day.partialLeaveStart;
      entity.partialLeaveEnd = day.partialLeaveEnd;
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
        .flatMap((day) => (day.partialLeaveType ? [day.dayType, day.partialLeaveType] : [day.dayType]))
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

  private hoursBetween(start: string, end: string): number {
    const [startHours, startMinutes] = start.split(':').map(Number);
    const [endHours, endMinutes] = end.split(':').map(Number);
    const startTotal = startHours * MINUTES_PER_HOUR + startMinutes;
    const endTotal = endHours * MINUTES_PER_HOUR + endMinutes;
    return ((endTotal - startTotal + MINUTES_PER_DAY) % MINUTES_PER_DAY) / MINUTES_PER_HOUR;
  }

  private partialLeave(
    day: ScheduleDayDto,
  ): Pick<ScheduleDay, 'partialLeaveType' | 'partialLeaveStart' | 'partialLeaveEnd' | 'leaveHours'> {
    if (!day.partialLeaveType) return { ...NO_PARTIAL_LEAVE, leaveHours: null };
    const start = day.partialLeaveStart;
    const end = day.partialLeaveEnd;
    if (!start || !end || start === end) {
      throw new BadRequestException(SCHEDULE_ERRORS.PARTIAL_LEAVE_NEEDS_TIMES);
    }
    return {
      partialLeaveType: day.partialLeaveType,
      partialLeaveStart: start,
      partialLeaveEnd: end,
      leaveHours: this.hoursBetween(start, end),
    };
  }

  private normalize(day: ScheduleDayDto): ScheduleDay {
    const noShift = { shiftStart: null, shiftEnd: null, ...NO_PARTIAL_LEAVE };
    if (day.dayType === 'off' || day.dayType === 'sick') {
      return { date: day.date, dayType: day.dayType, ...noShift, leaveHours: null };
    }
    if ((HOURLY_LEAVE_DAY_TYPES as readonly string[]).includes(day.dayType)) {
      const leaveHours = day.leaveHours ?? DEFAULT_LEAVE_HOURS;
      if (leaveHours <= 0 || leaveHours > MAX_LEAVE_HOURS) {
        throw new BadRequestException(SCHEDULE_ERRORS.LEAVE_HOURS_OUT_OF_RANGE);
      }
      return { date: day.date, dayType: day.dayType, ...noShift, leaveHours };
    }
    const partial = this.partialLeave(day);
    if (!day.shiftStart && !day.shiftEnd) {
      return { date: day.date, dayType: 'work', shiftStart: null, shiftEnd: null, ...partial };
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
      ...partial,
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
      partialLeaveType: row.partialLeaveType ?? null,
      partialLeaveStart: row.partialLeaveStart
        ? row.partialLeaveStart.slice(0, TIME_LENGTH_WITHOUT_SECONDS)
        : null,
      partialLeaveEnd: row.partialLeaveEnd
        ? row.partialLeaveEnd.slice(0, TIME_LENGTH_WITHOUT_SECONDS)
        : null,
    };
  }
}
