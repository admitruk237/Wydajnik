import { Injectable } from '@nestjs/common';
import {
  CalcSettings,
  DailyInput,
  DailyResult,
  ThresholdDef,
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
}
