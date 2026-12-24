import { Injectable } from '@nestjs/common';
import { roundMoney } from '../../common/utils/round-money.util';
import { sumBy } from '../../common/utils/sum-by.util';
import { EMPTY_DAILY_RESULT, ZERO_LEAVE_SUMMARY } from '../constants/calculation.constants';
import type {
  CalcSettings,
  DailyInput,
  DailyResult,
  MonthlySummary,
  ThresholdDef,
  WidgetData,
} from '../types/calculation.types';
import { computeProductiveHours, computeProductivity } from '../utils/productivity.util';
import { findThreshold, sortThresholds, thresholdRate } from '../utils/threshold.util';

interface AgencyPay {
  basePay: number;
  nightBonus: number;
  housingBonus: number;
}

@Injectable()
export class CalculationService {
  public calculateDaily(
    input: DailyInput,
    settings: CalcSettings,
    fullyManagerialDayThreshold: ThresholdDef | null,
  ): DailyResult {
    if (!(input.hoursWorked > 0)) return EMPTY_DAILY_RESULT;

    const productivity = computeProductivity(input);
    const threshold = findThreshold(productivity, settings.thresholds);
    const paidThreshold = productivity === null ? fullyManagerialDayThreshold : threshold;

    return {
      ...EMPTY_DAILY_RESULT,
      ...this.toRoundedPay(this.computePay(input, paidThreshold, settings)),
      productivity,
      threshold,
    };
  }

  public calculateMonthly(entries: DailyInput[], settings: CalcSettings): MonthlySummary {
    const totals: DailyInput = {
      totalValue: sumBy(entries, (entry) => entry.totalValue),
      hoursWorked: sumBy(entries, (entry) => entry.hoursWorked),
      managerialHours: sumBy(entries, (entry) => entry.managerialHours),
      nightHours: sumBy(entries, (entry) => entry.nightHours),
      dayOffHours: sumBy(entries, (entry) => entry.dayOffHours),
    };
    const productivity = computeProductivity(totals);
    const threshold = findThreshold(productivity, settings.thresholds);

    return {
      ...ZERO_LEAVE_SUMMARY,
      totalValue: totals.totalValue,
      totalHours: totals.hoursWorked,
      totalManagerialHours: totals.managerialHours,
      totalNightHours: totals.nightHours,
      totalOvertimeDayHours: 0,
      totalOvertimeNightHours: 0,
      totalDayOffHours: totals.dayOffHours,
      dayOffWorkPay: 0,
      settlementPeriod: null,
      customBonusesTotal: 0,
      productivity,
      threshold,
      overtimeBonus: 0,
      akordBonus: 0,
      netTotal: null,
      ...this.toRoundedPay(this.computePay(totals, threshold, settings)),
    };
  }

  public calculateWidgets(entries: DailyInput[], settings: CalcSettings): WidgetData {
    const totalValue = sumBy(entries, (entry) => entry.totalValue);
    const totalHours = sumBy(entries, (entry) => entry.hoursWorked);
    const managerialHours = sumBy(entries, (entry) => entry.managerialHours);
    const avgDailyHours = entries.length ? totalHours / entries.length : null;
    const productiveHours = computeProductiveHours({ hoursWorked: totalHours, managerialHours });
    const productivity = computeProductivity({ totalValue, hoursWorked: totalHours, managerialHours });

    if (productivity === null) {
      return {
        currentThreshold: null,
        nextThreshold: null,
        productivity: null,
        paymentType: settings.paymentType,
        avgDailyHours,
        pointsBuffer: null,
        pointsBufferPerHour: null,
        pointsToNext: null,
      };
    }

    const current = findThreshold(productivity, settings.thresholds);
    const next = this.findNextThreshold(current, settings.thresholds);

    return {
      currentThreshold: current,
      nextThreshold: next,
      productivity: roundMoney(productivity),
      paymentType: settings.paymentType,
      avgDailyHours: avgDailyHours ? roundMoney(avgDailyHours) : null,
      pointsBuffer: current ? roundMoney(totalValue - current.minValue * productiveHours) : null,
      pointsBufferPerHour: current ? roundMoney(productivity - current.minValue) : null,
      pointsToNext: next ? roundMoney(next.minValue * productiveHours - totalValue) : null,
    };
  }

  private findNextThreshold(current: ThresholdDef | null, thresholds: ThresholdDef[]): ThresholdDef | null {
    const sorted = sortThresholds(thresholds);
    const next = current ? sorted.find(({ minValue }) => minValue > current.maxValue) : sorted[0];
    return next ?? null;
  }

  private computePay(input: DailyInput, threshold: ThresholdDef | null, settings: CalcSettings): AgencyPay {
    const paidUnits = settings.paymentType === 'per_hour' ? input.hoursWorked : input.totalValue;
    return {
      basePay: thresholdRate(threshold) * paidUnits,
      nightBonus: settings.nightBonusEnabled ? settings.nightBonusRate * input.nightHours : 0,
      housingBonus: settings.housingBonusEnabled ? settings.housingBonusAmount * input.hoursWorked : 0,
    };
  }

  private toRoundedPay({ basePay, nightBonus, housingBonus }: AgencyPay): AgencyPay & { total: number } {
    return {
      basePay: roundMoney(basePay),
      nightBonus: roundMoney(nightBonus),
      housingBonus: roundMoney(housingBonus),
      total: roundMoney(basePay + nightBonus + housingBonus),
    };
  }
}
