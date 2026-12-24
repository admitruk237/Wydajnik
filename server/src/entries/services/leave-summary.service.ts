import { Injectable } from '@nestjs/common';
import {
  AVERAGE_GROSS_LOOKBACK_MONTHS,
  VARIABLE_RATE_LOOKBACK_MONTHS,
  ZERO_LEAVE_SUMMARY,
} from '../../calculation/constants/calculation.constants';
import { CalculationService } from '../../calculation/services/calculation.service';
import { ContractCalculationService } from '../../calculation/services/contract-calculation.service';
import type { CalcSettings, LeaveSummary } from '../../calculation/types/calculation.types';
import {
  calculateLeavePay,
  computeAverageGross,
  computeVariableRate,
  type PastMonthFigures,
} from '../../calculation/utils/leave-pay.util';
import { getWorkingHoursNorm } from '../../calculation/utils/working-hours-norm.util';
import { monthDateRange, monthOf, previousMonths } from '../../common/utils/month.util';
import { roundMoney } from '../../common/utils/round-money.util';
import { sumBy } from '../../common/utils/sum-by.util';
import type { ContractSettings } from '../../contract-settings/entities/contract-settings.entity';
import { ScheduleService } from '../../schedule/services/schedule.service';
import type { ScheduleDay } from '../../schedule/types/schedule.types';
import type { UserSettings } from '../../settings/entities/user-settings.entity';
import { PERCENT_DIVISOR } from '../constants/entries.constants';
import type { DerivedEntry } from '../types/entries.types';
import { toContractCalcSettings, toContractDailyInput, toDailyInput } from '../utils/calculation-input.util';
import { countSickDays, sumLeaveHours } from '../utils/leave-hours.util';
import { DerivedEntriesService } from './derived-entries.service';

interface PastMonth extends PastMonthFigures {
  hasEntries: boolean;
  total: number;
}

const EMPTY_PAST_MONTH: PastMonth = { hasEntries: false, total: 0, variablePay: 0, hoursWorked: 0 };

@Injectable()
export class LeaveSummaryService {
  constructor(
    private readonly derivedEntriesService: DerivedEntriesService,
    private readonly scheduleService: ScheduleService,
    private readonly calculationService: CalculationService,
    private readonly contractCalculationService: ContractCalculationService,
  ) {}

  public async getAgencyLeave(
    userId: string,
    month: string,
    userSettings: UserSettings,
    calcSettings: CalcSettings,
  ): Promise<LeaveSummary> {
    const plans = await this.findPlans(userId, month);
    const vacationHours = userSettings.agencyPaysVacation ? sumLeaveHours(plans, 'vacation') : 0;
    const sickDays = userSettings.agencyPaysSickLeave ? countSickDays(plans) : 0;
    if (!vacationHours && !sickDays) return ZERO_LEAVE_SUMMARY;

    const averageDailyPay = sickDays ? await this.getAverageDailyPay(userId, month, calcSettings) : 0;
    const sickPayShare = Number(userSettings.sickLeavePercent) / PERCENT_DIVISOR;
    return {
      ...ZERO_LEAVE_SUMMARY,
      vacationHours,
      sickDays,
      leaveSupplement: roundMoney(vacationHours * Number(userSettings.vacationHourlyRate)),
      sickPay: roundMoney(sickDays * averageDailyPay * sickPayShare),
    };
  }

  public async getContractLeave(
    userId: string,
    month: string,
    settings: ContractSettings,
    customBonusesTotal: number,
  ): Promise<LeaveSummary> {
    const plans = await this.findPlans(userId, month);
    const leave = {
      vacationHours: sumLeaveHours(plans, 'vacation'),
      childcareHours: sumLeaveHours(plans, 'childcare'),
      forceMajeureHours: sumLeaveHours(plans, 'force_majeure'),
      sickDays: countSickDays(plans),
    };
    if (!Object.values(leave).some(Boolean)) return ZERO_LEAVE_SUMMARY;

    const monthlySalary = Number(settings.monthlySalary);
    const pastMonths = await this.getPastMonths(userId, month, settings, customBonusesTotal);
    const pastTotals = pastMonths.filter(({ hasEntries }) => hasEntries).map(({ total }) => total);
    return calculateLeavePay({
      ...leave,
      monthlySalary,
      hourlySalary: monthlySalary / getWorkingHoursNorm(month),
      variableRate: computeVariableRate(pastMonths.slice(0, VARIABLE_RATE_LOOKBACK_MONTHS)),
      averageGross: computeAverageGross(pastTotals, monthlySalary),
    });
  }

  private findPlans(userId: string, month: string): Promise<ScheduleDay[]> {
    const { start, end } = monthDateRange(month);
    return this.scheduleService.findRange(userId, start, end);
  }

  private async getAverageDailyPay(userId: string, month: string, settings: CalcSettings): Promise<number> {
    const months = previousMonths(month, VARIABLE_RATE_LOOKBACK_MONTHS);
    const entries = await this.derivedEntriesService.findMonths(userId, months[months.length - 1], months[0]);
    if (!entries.length) return 0;
    const inputs = entries.map(toDailyInput);
    const { threshold } = this.calculationService.calculateMonthly(inputs, settings);
    const total = sumBy(inputs, (input) => this.calculationService.calculateDaily(input, settings, threshold).total);
    return total / entries.length;
  }

  private async getPastMonths(
    userId: string,
    month: string,
    settings: ContractSettings,
    customBonusesTotal: number,
  ): Promise<PastMonth[]> {
    const months = previousMonths(month, AVERAGE_GROSS_LOOKBACK_MONTHS);
    const entries = await this.derivedEntriesService.findMonths(userId, months[months.length - 1], months[0]);
    return months.map((pastMonth) =>
      this.summarizePastMonth(
        pastMonth,
        entries.filter(({ entry }) => monthOf(entry.date) === pastMonth),
        settings,
        customBonusesTotal,
      ),
    );
  }

  private summarizePastMonth(
    month: string,
    entries: DerivedEntry[],
    settings: ContractSettings,
    customBonusesTotal: number,
  ): PastMonth {
    if (!entries.length) return EMPTY_PAST_MONTH;
    const { total, akordBonus, nightBonus, overtimeBonus, totalHours } =
      this.contractCalculationService.calculateMonthly(
        entries.map(toContractDailyInput),
        toContractCalcSettings(settings, month),
        customBonusesTotal,
      );
    return {
      hasEntries: true,
      total,
      variablePay: akordBonus + nightBonus + overtimeBonus,
      hoursWorked: totalHours,
    };
  }
}
