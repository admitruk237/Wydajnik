import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { SettlementPeriodSummary } from '../../calculation/types/calculation.types';
import { computeDayOffWorkPay } from '../../calculation/utils/contract-rates.util';
import { getSettlementPeriodRange } from '../../calculation/utils/settlement-period.util';
import { getWorkingHoursNorm } from '../../calculation/utils/working-hours-norm.util';
import { formatMonth, monthDateRange, monthOf, previousMonths } from '../../common/utils/month.util';
import { roundMoney } from '../../common/utils/round-money.util';
import { sumBy } from '../../common/utils/sum-by.util';
import type { ContractSettings } from '../../contract-settings/entities/contract-settings.entity';
import { ContractSettingsService } from '../../contract-settings/services/contract-settings.service';
import { ScheduleService } from '../../schedule/services/schedule.service';
import { SettingsService } from '../../settings/services/settings.service';
import { ENTRY_ERRORS, HISTORY_START_DATE } from '../constants/entries.constants';
import type { DayOffPayoutResponse } from '../dto';
import type { DailyEntry } from '../entities/daily-entry.entity';
import { EntriesRepository } from '../repository/entries.repository';
import type { DayOffPayouts, DerivedEntry } from '../types/entries.types';
import { deriveEntry } from '../utils/derive-entry.util';
import { DerivedEntriesService } from './derived-entries.service';

@Injectable()
export class DayOffWorkService {
  constructor(
    private readonly entriesRepository: EntriesRepository,
    private readonly derivedEntriesService: DerivedEntriesService,
    private readonly scheduleService: ScheduleService,
    private readonly settingsService: SettingsService,
    private readonly contractSettingsService: ContractSettingsService,
  ) {}

  public async getSettlementPeriod(
    userId: string,
    month: string,
    { settlementPeriodMonths, monthlySalary }: ContractSettings,
  ): Promise<SettlementPeriodSummary> {
    const { startMonth, endMonth, months, payoutAfter } = getSettlementPeriodRange(month, settlementPeriodMonths);
    const entries = await this.derivedEntriesService.findMonths(userId, startMonth, endMonth);
    const hoursByMonth = months.map((periodMonth) => ({
      periodMonth,
      dayOffHours: sumBy(
        entries.filter(({ entry }) => monthOf(entry.date) === periodMonth),
        ({ dayOffHours }) => dayOffHours,
      ),
    }));

    return {
      startMonth,
      endMonth,
      dayOffHours: sumBy(hoursByMonth, ({ dayOffHours }) => dayOffHours),
      dayOffWorkPay: roundMoney(
        sumBy(hoursByMonth, ({ periodMonth, dayOffHours }) =>
          this.priceDayOffHours(periodMonth, dayOffHours, monthlySalary),
        ),
      ),
      payoutAfter,
    };
  }

  public async getPayouts(userId: string, month: string, monthlySalary: number): Promise<DayOffPayouts> {
    const [entries, paidEntries] = await Promise.all([
      this.derivedEntriesService.findRange(userId, HISTORY_START_DATE, monthDateRange(month).end),
      this.entriesRepository.findPaidIntoMonth(userId, month),
    ]);
    const pending = entries
      .filter(({ dayOffHours, entry }) => dayOffHours > 0 && !entry.dayOffPaidMonth)
      .map((derived) => ({
        entryId: derived.entry.id,
        date: derived.entry.date,
        hours: derived.dayOffHours,
        amount: this.payoutAmount(derived, monthlySalary),
      }))
      .sort((first, second) => first.date.localeCompare(second.date));
    const paidTotal = roundMoney(sumBy(paidEntries, ({ dayOffPaidAmount }) => Number(dayOffPaidAmount ?? 0)));
    return { pending, paidTotal };
  }

  public async markPaid(userId: string, entryId: string, now: Date): Promise<DayOffPayoutResponse> {
    await this.assertHasContract(userId);
    const entry = await this.findUnpaidOrThrow(userId, entryId);
    const derived = deriveEntry(entry, await this.scheduleService.findByDate(userId, entry.date));
    if (derived.dayOffHours <= 0) throw new BadRequestException(ENTRY_ERRORS.NOT_DAY_OFF_WORK);

    const { monthlySalary } = await this.contractSettingsService.getForUser(userId);
    const [paidMonth] = previousMonths(formatMonth(now.getFullYear(), now.getMonth() + 1), 1);
    const amount = this.payoutAmount(derived, monthlySalary);
    await this.entriesRepository.save(Object.assign(entry, { dayOffPaidMonth: paidMonth, dayOffPaidAmount: amount }));
    return { paidMonth, amount };
  }

  private async assertHasContract(userId: string): Promise<void> {
    const { employmentType } = await this.settingsService.getForUser(userId);
    if (employmentType !== 'umowa_o_prace') throw new BadRequestException(ENTRY_ERRORS.DAY_OFF_NEEDS_CONTRACT);
  }

  private async findUnpaidOrThrow(userId: string, entryId: string): Promise<DailyEntry> {
    const entry = await this.entriesRepository.findById(userId, entryId);
    if (!entry) throw new NotFoundException(ENTRY_ERRORS.NOT_FOUND);
    if (entry.dayOffPaidMonth) throw new BadRequestException(ENTRY_ERRORS.DAY_OFF_ALREADY_PAID);
    return entry;
  }

  private payoutAmount({ entry, dayOffHours }: DerivedEntry, monthlySalary: number): number {
    return roundMoney(this.priceDayOffHours(entry.date, dayOffHours, monthlySalary));
  }

  private priceDayOffHours(monthOrDate: string, dayOffHours: number, monthlySalary: number): number {
    return computeDayOffWorkPay(monthlySalary / getWorkingHoursNorm(monthOrDate), dayOffHours);
  }
}
