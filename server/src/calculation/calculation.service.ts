import { Injectable } from '@nestjs/common';
import {
  CalcSettings,
  ContractCalcSettings,
  ContractDailyInput,
  DailyInput,
  DailyResult,
  MonthlySummary,
  ThresholdDef,
  WidgetData,
} from './calculation.types';
import {
  DAY_OFF_WORK_MULTIPLIER,
  NIGHT_BONUS_SHARE_OF_MINIMUM_WAGE,
  OVERTIME_DAY_MULTIPLIER,
  OVERTIME_NIGHT_MULTIPLIER,
} from './constants/calculation.constants';
import { ZERO_LEAVE_SUMMARY } from './leave-pay.util';

@Injectable()
export class CalculationService {
  findThreshold(
    productivity: number,
    thresholds: ThresholdDef[],
  ): ThresholdDef | null {
    if (!thresholds.length) return null;
    const sorted = [...thresholds].sort((a, b) => a.minValue - b.minValue);
    const lowest = sorted[0];
    const highest = sorted[sorted.length - 1];
    if (productivity < lowest.minValue) return null;
    if (productivity > highest.maxValue) return highest;
    return (
      sorted.find(
        (t) => productivity >= t.minValue && productivity <= t.maxValue,
      ) ?? null
    );
  }

  dayOffWorkPay(hourlyRate: number, dayOffHours: number): number {
    return hourlyRate * DAY_OFF_WORK_MULTIPLIER * dayOffHours;
  }

  private round(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  private thresholdRate(threshold: ThresholdDef | null): number {
    return threshold?.rate ?? 0;
  }

  private contractRates(settings: ContractCalcSettings): {
    hourlyRate: number;
    nightRate: number;
  } {
    return {
      hourlyRate: settings.monthlySalary / settings.workingHoursNorm,
      nightRate:
        (NIGHT_BONUS_SHARE_OF_MINIMUM_WAGE * settings.minimumWage) /
        settings.workingHoursNorm,
    };
  }

  calculateDaily(input: DailyInput, settings: CalcSettings): DailyResult {
    const { totalValue, hoursWorked, nightHours } = input;

    if (!hoursWorked || hoursWorked <= 0) {
      return {
        productivity: null,
        threshold: null,
        basePay: 0,
        nightBonus: 0,
        housingBonus: 0,
        overtimeBonus: 0,
        akordBonus: 0,
        dayOffWorkPay: 0,
        total: 0,
      };
    }

    const productivity = totalValue / hoursWorked;
    const threshold = this.findThreshold(productivity, settings.thresholds);
    const rate = this.thresholdRate(threshold);

    const basePay =
      settings.paymentType === 'per_hour'
        ? rate * hoursWorked
        : rate * totalValue;

    const nightBonus = settings.nightBonusEnabled
      ? settings.nightBonusRate * nightHours
      : 0;

    const housingBonus = settings.housingBonusEnabled
      ? settings.housingBonusAmount * hoursWorked
      : 0;

    return {
      productivity,
      threshold,
      basePay: this.round(basePay),
      nightBonus: this.round(nightBonus),
      housingBonus: this.round(housingBonus),
      overtimeBonus: 0,
      akordBonus: 0,
      dayOffWorkPay: 0,
      total: this.round(basePay + nightBonus + housingBonus),
    };
  }

  calculateMonthly(
    entries: DailyInput[],
    settings: CalcSettings,
  ): MonthlySummary {
    const totalValue = entries.reduce((s, e) => s + e.totalValue, 0);
    const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0);
    const totalNightHours = entries.reduce((s, e) => s + e.nightHours, 0);
    const totalDayOffHours = entries.reduce((s, e) => s + e.dayOffHours, 0);

    const nightBonus = settings.nightBonusEnabled
      ? settings.nightBonusRate * totalNightHours
      : 0;
    const housingBonus = settings.housingBonusEnabled
      ? settings.housingBonusAmount * totalHours
      : 0;

    if (totalHours <= 0) {
      return {
        totalValue,
        totalHours,
        totalNightHours,
        totalOvertimeDayHours: 0,
        totalOvertimeNightHours: 0,
        totalDayOffHours,
        dayOffWorkPay: 0,
        settlementPeriod: null,
        customBonusesTotal: 0,
        ...ZERO_LEAVE_SUMMARY,
        productivity: null,
        threshold: null,
        basePay: 0,
        nightBonus: this.round(nightBonus),
        housingBonus: this.round(housingBonus),
        overtimeBonus: 0,
        akordBonus: 0,
        netTotal: null,
        total: this.round(nightBonus + housingBonus),
      };
    }

    const productivity = totalValue / totalHours;
    const threshold = this.findThreshold(productivity, settings.thresholds);
    const rate = this.thresholdRate(threshold);
    const basePay =
      settings.paymentType === 'per_hour'
        ? rate * totalHours
        : rate * totalValue;

    return {
      totalValue,
      totalHours,
      totalNightHours,
      totalOvertimeDayHours: 0,
      totalOvertimeNightHours: 0,
      totalDayOffHours,
      dayOffWorkPay: 0,
      settlementPeriod: null,
      customBonusesTotal: 0,
      ...ZERO_LEAVE_SUMMARY,
      productivity,
      threshold,
      basePay: this.round(basePay),
      nightBonus: this.round(nightBonus),
      housingBonus: this.round(housingBonus),
      overtimeBonus: 0,
      akordBonus: 0,
      netTotal: null,
      total: this.round(basePay + nightBonus + housingBonus),
    };
  }

  calculateWidgets(
    entries: DailyInput[],
    settings: CalcSettings,
  ): WidgetData {
    const totalValue = entries.reduce((s, e) => s + e.totalValue, 0);
    const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0);
    const avgDailyHours = entries.length ? totalHours / entries.length : null;

    if (totalHours <= 0) {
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

    const productivity = totalValue / totalHours;
    const current = this.findThreshold(productivity, settings.thresholds);

    let pointsBuffer: number | null = null;
    let pointsBufferPerHour: number | null = null;
    if (current) {
      pointsBuffer = this.round(totalValue - current.minValue * totalHours);
      pointsBufferPerHour = this.round(productivity - current.minValue);
    }

    const sorted = [...settings.thresholds].sort(
      (a, b) => a.minValue - b.minValue,
    );
    const next = current
      ? sorted.find((t) => t.minValue > current.maxValue) ?? null
      : sorted[0] ?? null;

    let pointsToNext: number | null = null;
    if (next) {
      pointsToNext = this.round(next.minValue * totalHours - totalValue);
    }

    return {
      currentThreshold: current,
      nextThreshold: next,
      productivity: this.round(productivity),
      paymentType: settings.paymentType,
      avgDailyHours: avgDailyHours ? this.round(avgDailyHours) : null,
      pointsBuffer,
      pointsBufferPerHour,
      pointsToNext,
    };
  }

  calculateDailyContract(
    input: ContractDailyInput,
    settings: ContractCalcSettings,
  ): DailyResult {
    const {
      totalValue,
      hoursWorked,
      nightHours,
      overtimeDayHours,
      overtimeNightHours,
      dayOffHours,
    } = input;

    if (!hoursWorked || hoursWorked <= 0) {
      return {
        productivity: null,
        threshold: null,
        basePay: 0,
        nightBonus: 0,
        housingBonus: 0,
        overtimeBonus: 0,
        akordBonus: 0,
        dayOffWorkPay: 0,
        total: 0,
      };
    }

    const { hourlyRate, nightRate } = this.contractRates(settings);

    // Base salary is a monthly concept — never allocated to a single day.
    const basePay = 0;
    const nightBonus = nightRate * nightHours;
    const overtimeBonus =
      hourlyRate * OVERTIME_DAY_MULTIPLIER * overtimeDayHours +
      hourlyRate * OVERTIME_NIGHT_MULTIPLIER * overtimeNightHours;

    const productivity = totalValue / hoursWorked;
    const threshold = this.findThreshold(productivity, settings.akordThresholds);
    const akordBonus = this.thresholdRate(threshold) * totalValue;

    return {
      productivity,
      threshold,
      dayOffWorkPay: this.round(this.dayOffWorkPay(hourlyRate, dayOffHours)),
      basePay,
      nightBonus: this.round(nightBonus),
      housingBonus: 0,
      overtimeBonus: this.round(overtimeBonus),
      akordBonus: this.round(akordBonus),
      total: this.round(nightBonus + overtimeBonus + akordBonus),
    };
  }

  calculateMonthlyContract(
    entries: ContractDailyInput[],
    settings: ContractCalcSettings,
    customBonusesTotal: number,
  ): MonthlySummary {
    const totalValue = entries.reduce((s, e) => s + e.totalValue, 0);
    const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0);
    const totalNightHours = entries.reduce((s, e) => s + e.nightHours, 0);
    const totalOvertimeDayHours = entries.reduce((s, e) => s + e.overtimeDayHours, 0);
    const totalOvertimeNightHours = entries.reduce((s, e) => s + e.overtimeNightHours, 0);
    const totalDayOffHours = entries.reduce((s, e) => s + e.dayOffHours, 0);

    const { hourlyRate, nightRate } = this.contractRates(settings);

    const nightBonus = nightRate * totalNightHours;
    const overtimeBonus =
      hourlyRate * OVERTIME_DAY_MULTIPLIER * totalOvertimeDayHours +
      hourlyRate * OVERTIME_NIGHT_MULTIPLIER * totalOvertimeNightHours;

    const dayOffWorkPay = this.round(
      this.dayOffWorkPay(hourlyRate, totalDayOffHours),
    );

    if (totalHours <= 0) {
      return {
        totalValue,
        totalHours,
        totalNightHours,
        totalOvertimeDayHours,
        totalOvertimeNightHours,
        totalDayOffHours,
        dayOffWorkPay,
        settlementPeriod: null,
        customBonusesTotal: this.round(customBonusesTotal),
        ...ZERO_LEAVE_SUMMARY,
        productivity: null,
        threshold: null,
        basePay: this.round(settings.monthlySalary),
        nightBonus: this.round(nightBonus),
        housingBonus: 0,
        overtimeBonus: this.round(overtimeBonus),
        akordBonus: 0,
        netTotal: null,
        total: this.round(
          settings.monthlySalary + nightBonus + overtimeBonus + customBonusesTotal,
        ),
      };
    }

    const basePay = settings.monthlySalary;
    const productivity = totalValue / totalHours;
    const threshold = this.findThreshold(productivity, settings.akordThresholds);
    const akordBonus = this.thresholdRate(threshold) * totalValue;

    return {
      totalValue,
      totalHours,
      totalNightHours,
      totalOvertimeDayHours,
      totalOvertimeNightHours,
      totalDayOffHours,
      dayOffWorkPay,
      settlementPeriod: null,
      customBonusesTotal: this.round(customBonusesTotal),
      ...ZERO_LEAVE_SUMMARY,
      productivity,
      threshold,
      basePay: this.round(basePay),
      nightBonus: this.round(nightBonus),
      housingBonus: 0,
      overtimeBonus: this.round(overtimeBonus),
      akordBonus: this.round(akordBonus),
      netTotal: null,
      total: this.round(
        basePay + nightBonus + overtimeBonus + akordBonus + customBonusesTotal,
      ),
    };
  }
}
