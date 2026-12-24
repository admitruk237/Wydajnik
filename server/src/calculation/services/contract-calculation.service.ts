import { Injectable } from '@nestjs/common';
import { roundMoney } from '../../common/utils/round-money.util';
import { sumBy } from '../../common/utils/sum-by.util';
import { EMPTY_DAILY_RESULT, ZERO_LEAVE_SUMMARY } from '../constants/calculation.constants';
import type { ContractCalcSettings, ContractDailyInput, DailyResult, MonthlySummary } from '../types/calculation.types';
import { computeContractRates, computeDayOffWorkPay, computeOvertimeBonus } from '../utils/contract-rates.util';
import { computeProductivity } from '../utils/productivity.util';
import { findThreshold, thresholdRate } from '../utils/threshold.util';

@Injectable()
export class ContractCalculationService {
  public calculateDaily(input: ContractDailyInput, settings: ContractCalcSettings): DailyResult {
    if (!(input.hoursWorked > 0)) return EMPTY_DAILY_RESULT;

    const { hourlyRate, nightRate } = computeContractRates(settings);
    const productivity = computeProductivity(input);
    const threshold = findThreshold(productivity, settings.akordThresholds);
    const nightBonus = nightRate * input.nightHours;
    const overtimeBonus = computeOvertimeBonus(hourlyRate, input.overtimeDayHours, input.overtimeNightHours);
    const akordBonus = thresholdRate(threshold) * input.totalValue;

    return {
      ...EMPTY_DAILY_RESULT,
      productivity,
      threshold,
      dayOffWorkPay: roundMoney(computeDayOffWorkPay(hourlyRate, input.dayOffHours)),
      nightBonus: roundMoney(nightBonus),
      overtimeBonus: roundMoney(overtimeBonus),
      akordBonus: roundMoney(akordBonus),
      total: roundMoney(nightBonus + overtimeBonus + akordBonus),
    };
  }

  public calculateMonthly(
    entries: ContractDailyInput[],
    settings: ContractCalcSettings,
    customBonusesTotal: number,
  ): MonthlySummary {
    const totalValue = sumBy(entries, (entry) => entry.totalValue);
    const totalHours = sumBy(entries, (entry) => entry.hoursWorked);
    const totalManagerialHours = sumBy(entries, (entry) => entry.managerialHours);
    const totalNightHours = sumBy(entries, (entry) => entry.nightHours);
    const totalOvertimeDayHours = sumBy(entries, (entry) => entry.overtimeDayHours);
    const totalOvertimeNightHours = sumBy(entries, (entry) => entry.overtimeNightHours);
    const totalDayOffHours = sumBy(entries, (entry) => entry.dayOffHours);

    const { hourlyRate, nightRate } = computeContractRates(settings);
    const productivity = computeProductivity({
      totalValue,
      hoursWorked: totalHours,
      managerialHours: totalManagerialHours,
    });
    const threshold = findThreshold(productivity, settings.akordThresholds);
    const basePay = settings.monthlySalary;
    const nightBonus = nightRate * totalNightHours;
    const overtimeBonus = computeOvertimeBonus(hourlyRate, totalOvertimeDayHours, totalOvertimeNightHours);
    const akordBonus = thresholdRate(threshold) * totalValue;

    return {
      ...ZERO_LEAVE_SUMMARY,
      totalValue,
      totalHours,
      totalManagerialHours,
      totalNightHours,
      totalOvertimeDayHours,
      totalOvertimeNightHours,
      totalDayOffHours,
      dayOffWorkPay: roundMoney(computeDayOffWorkPay(hourlyRate, totalDayOffHours)),
      settlementPeriod: null,
      customBonusesTotal: roundMoney(customBonusesTotal),
      productivity,
      threshold,
      basePay: roundMoney(basePay),
      nightBonus: roundMoney(nightBonus),
      housingBonus: 0,
      overtimeBonus: roundMoney(overtimeBonus),
      akordBonus: roundMoney(akordBonus),
      netTotal: null,
      total: roundMoney(basePay + nightBonus + overtimeBonus + akordBonus + customBonusesTotal),
    };
  }
}
