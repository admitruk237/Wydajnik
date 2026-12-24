import { Injectable } from '@nestjs/common';
import { monthDateRange } from '../../common/utils/month.util';
import { ScheduleService } from '../../schedule/services/schedule.service';
import { EntriesRepository } from '../repository/entries.repository';
import type { DerivedEntry } from '../types/entries.types';
import { deriveEntry } from '../utils/derive-entry.util';

@Injectable()
export class DerivedEntriesService {
  constructor(
    private readonly entriesRepository: EntriesRepository,
    private readonly scheduleService: ScheduleService,
  ) {}

  public async findRange(userId: string, start: string, end: string): Promise<DerivedEntry[]> {
    const [entries, plans] = await Promise.all([
      this.entriesRepository.findRange(userId, start, end),
      this.scheduleService.findRange(userId, start, end),
    ]);
    const planByDate = new Map(plans.map((plan) => [plan.date, plan]));
    return entries.map((entry) => deriveEntry(entry, planByDate.get(entry.date) ?? null));
  }

  public findMonths(userId: string, firstMonth: string, lastMonth: string): Promise<DerivedEntry[]> {
    return this.findRange(userId, monthDateRange(firstMonth).start, monthDateRange(lastMonth).end);
  }
}
