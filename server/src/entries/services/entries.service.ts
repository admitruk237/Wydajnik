import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { currentUtcDate, currentUtcMonth, dayBefore, monthDateRange } from '../../common/utils/month.util';
import { ScheduleService } from '../../schedule/services/schedule.service';
import { ENTRY_ERRORS } from '../constants/entries.constants';
import type { CreateSummaryEntryBody, UpsertEntryBody } from '../dto';
import type { DailyEntry } from '../entities/daily-entry.entity';
import { EntriesRepository } from '../repository/entries.repository';
import { deriveShift } from '../utils/derive-entry.util';

@Injectable()
export class EntriesService {
  constructor(
    private readonly entriesRepository: EntriesRepository,
    private readonly scheduleService: ScheduleService,
  ) {}

  public async upsert(userId: string, body: UpsertEntryBody): Promise<DailyEntry> {
    const { date, totalValue, startTime, endTime, managerialHours = 0 } = body;
    const plan = await this.scheduleService.findByDate(userId, date);
    const { dayOffHours: _dayOffHours, ...shiftHours } = deriveShift(startTime, endTime, plan);
    this.assertManagerialHoursFit(managerialHours, shiftHours.hoursWorked);
    return this.entriesRepository.upsertByDate(userId, date, {
      totalValue,
      startTime,
      endTime,
      managerialHours,
      ...shiftHours,
    });
  }

  public async createSummary(userId: string, body: CreateSummaryEntryBody): Promise<DailyEntry> {
    const { totalValue, hoursWorked, nightHours, managerialHours = 0 } = body;
    if (nightHours > hoursWorked) throw new BadRequestException(ENTRY_ERRORS.NIGHT_HOURS_EXCEED_WORKED);
    this.assertManagerialHoursFit(managerialHours, hoursWorked);
    return this.entriesRepository.upsertByDate(userId, await this.findSummaryDate(userId), {
      totalValue,
      hoursWorked,
      nightHours,
      managerialHours,
      overtimeDayHours: 0,
      overtimeNightHours: 0,
      startTime: null,
      endTime: null,
    });
  }

  public async remove(userId: string, id: string): Promise<void> {
    const entry = await this.entriesRepository.findById(userId, id);
    if (!entry) throw new NotFoundException(ENTRY_ERRORS.NOT_FOUND);
    await this.entriesRepository.remove(entry);
  }

  private assertManagerialHoursFit(managerialHours: number, hoursWorked: number): void {
    if (managerialHours > hoursWorked) throw new BadRequestException(ENTRY_ERRORS.MANAGERIAL_HOURS_EXCEED_WORKED);
  }

  private async findSummaryDate(userId: string): Promise<string> {
    const { start, end } = monthDateRange(currentUtcMonth());
    const entries = await this.entriesRepository.findRange(userId, start, end);
    const earliestShiftDate = entries.find(({ startTime }) => startTime !== null)?.date;
    const yesterdayReservedForNextEntry = dayBefore(currentUtcDate());

    let candidate = dayBefore(earliestShiftDate ?? yesterdayReservedForNextEntry);
    while (await this.hasShiftOn(userId, candidate)) {
      candidate = dayBefore(candidate);
    }
    return candidate;
  }

  private async hasShiftOn(userId: string, date: string): Promise<boolean> {
    const entry = await this.entriesRepository.findByDate(userId, date);
    return entry !== null && entry.startTime !== null;
  }
}
