import { Injectable } from '@nestjs/common';
import {
  CalcSettings,
  DailyInput,
  DailyResult,
  MonthlySummary,
  ThresholdDef,
  WidgetData,
} from './calculation.types';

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

  private round(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  calculateDaily(input: DailyInput, settings: CalcSettings): DailyResult {
    const { totalValue, hoursWorked, nightHours, housingApplies } = input;

    if (!hoursWorked || hoursWorked <= 0) {
      return {
        productivity: null,
        threshold: null,
        basePay: 0,
        nightBonus: 0,
        housingBonus: 0,
        total: 0,
      };
    }

    const productivity = totalValue / hoursWorked;
    const threshold = this.findThreshold(productivity, settings.thresholds);
    const rate = threshold ? threshold.rate : 0;

    const basePay =
      settings.paymentType === 'per_hour'
        ? rate * hoursWorked
        : rate * totalValue;

    const nightBonus = settings.nightBonusEnabled
      ? settings.nightBonusRate * nightHours
      : 0;

    const housingBonus =
      settings.housingBonusEnabled && housingApplies
        ? settings.housingBonusAmount
        : 0;

    return {
      productivity,
      threshold,
      basePay: this.round(basePay),
      nightBonus: this.round(nightBonus),
      housingBonus: this.round(housingBonus),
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

    const nightBonus = settings.nightBonusEnabled
      ? settings.nightBonusRate * totalNightHours
      : 0;
    const housingBonus = settings.housingBonusEnabled
      ? entries.filter((e) => e.housingApplies).length *
        settings.housingBonusAmount
      : 0;

    if (totalHours <= 0) {
      return {
        totalValue,
        totalHours,
        totalNightHours,
        productivity: null,
        threshold: null,
        basePay: 0,
        nightBonus: this.round(nightBonus),
        housingBonus: this.round(housingBonus),
        total: this.round(nightBonus + housingBonus),
      };
    }

    const productivity = totalValue / totalHours;
    const threshold = this.findThreshold(productivity, settings.thresholds);
    const rate = threshold ? threshold.rate : 0;
    const basePay =
      settings.paymentType === 'per_hour'
        ? rate * totalHours
        : rate * totalValue;

    return {
      totalValue,
      totalHours,
      totalNightHours,
      productivity,
      threshold,
      basePay: this.round(basePay),
      nightBonus: this.round(nightBonus),
      housingBonus: this.round(housingBonus),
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
        avgDailyHours,
        pointsBuffer: null,
        pointsBufferPerHour: null,
        pointsToNext: null,
        estimatedUnitsToNext: null,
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
    let estimatedUnitsToNext: number | null = null;
    if (next) {
      pointsToNext = this.round(next.minValue * totalHours - totalValue);
      estimatedUnitsToNext =
        avgDailyHours && avgDailyHours > 0
          ? this.round(pointsToNext / avgDailyHours)
          : null;
    }

    return {
      currentThreshold: current,
      avgDailyHours: avgDailyHours ? this.round(avgDailyHours) : null,
      pointsBuffer,
      pointsBufferPerHour,
      pointsToNext,
      estimatedUnitsToNext,
    };
  }
}
