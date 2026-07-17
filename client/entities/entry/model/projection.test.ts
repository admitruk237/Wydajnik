import { describe, it, expect } from 'vitest';
import {
  calculateStayOnThreshold,
  calculatePushToNext,
  REALISTIC_MAX_RATE_PER_HOUR,
} from './projection';

const currentThreshold = { level: 3, minValue: 146, maxValue: 155.99, rate: 30 };
const nextThreshold = { level: 4, minValue: 156, maxValue: 999, rate: 33 };

describe('calculateStayOnThreshold', () => {
  it('computes restable hours/days and a positive minimum sustainable rate when buffer is partial', () => {
    const r = calculateStayOnThreshold(currentThreshold, 1020, 10, 3);
    expect(r.restableHours).toBeCloseTo(6.99, 2); // 1020 / 146
    expect(r.fullyCovered).toBe(false); // 6.99h < 30h remaining
    expect(r.restableDays).toBeCloseTo(0.7, 1); // min(6.99/10, 3)
    expect(r.minSustainableRate).toBeCloseTo(112); // max(0, 146 - 1020/30)
  });

  it('reports fullyCovered and a zero minimum rate when the buffer exceeds all remaining hours', () => {
    const bigBufferThreshold = { level: 1, minValue: 100, maxValue: 145.99, rate: 25 };
    const r = calculateStayOnThreshold(bigBufferThreshold, 5000, 8, 2);
    expect(r.restableHours).toBeCloseTo(50); // 5000 / 100
    expect(r.fullyCovered).toBe(true); // 50h >= 16h remaining
    expect(r.restableDays).toBeCloseTo(2); // capped at remainingWorkingDays
    expect(r.minSustainableRate).toBe(0);
  });

  it('still returns restableHours when avgDailyHours is unknown, but leaves the rest null/false', () => {
    const t = { level: 1, minValue: 100, maxValue: 145.99, rate: 25 };
    const r = calculateStayOnThreshold(t, 500, null, 5);
    expect(r.restableHours).toBeCloseTo(5); // 500 / 100
    expect(r.restableDays).toBeNull();
    expect(r.fullyCovered).toBe(false);
    expect(r.minSustainableRate).toBeNull();
  });

  it('returns all nulls when there is no current threshold', () => {
    const r = calculateStayOnThreshold(null, 500, 8, 3);
    expect(r).toEqual({
      restableHours: null,
      restableDays: null,
      fullyCovered: false,
      minSustainableRate: null,
    });
  });

  it('returns null restableHours when the threshold minimum is zero', () => {
    const t = { level: 1, minValue: 0, maxValue: 99.99, rate: 25 };
    const r = calculateStayOnThreshold(t, 500, 8, 3);
    expect(r.restableHours).toBeNull();
  });
});

describe('calculatePushToNext', () => {
  it('computes the required rate, points needed, and threshold bonus (per_hour) when achievable', () => {
    const r = calculatePushToNext({
      currentThreshold,
      nextThreshold,
      pointsToNext: 300,
      avgDailyHours: 8,
      remainingWorkingDays: 3,
      paymentType: 'per_hour',
      totalHours: 100,
      totalValue: 15000,
    });
    // remainingWorkHours = 24; requiredRate = 156 + 300/24 = 168.5
    expect(r.achievable).toBe(true);
    expect(r.requiredRatePerHour).toBeCloseTo(168.5);
    expect(r.totalPointsNeeded).toBeCloseTo(4044); // 168.5 * 24
    // bonus = 33 * (100 + 24) - 30 * (100 + 24) = 4092 - 3720
    expect(r.thresholdBonus).toBeCloseTo(372);
  });

  it('computes the threshold bonus for per_package payment type', () => {
    const r = calculatePushToNext({
      currentThreshold,
      nextThreshold,
      pointsToNext: 300,
      avgDailyHours: 8,
      remainingWorkingDays: 3,
      paymentType: 'per_package',
      totalHours: 100,
      totalValue: 10000,
    });
    // totalPointsNeeded = 4044 (same math as above)
    // bonus = 33 * (10000 + 4044) - 30 * (10000 + 4044) = 463452 - 421320
    expect(r.thresholdBonus).toBeCloseTo(42132);
  });

  it('returns a null bonus when there is no current threshold', () => {
    const r = calculatePushToNext({
      currentThreshold: null,
      nextThreshold,
      pointsToNext: 300,
      avgDailyHours: 8,
      remainingWorkingDays: 3,
      paymentType: 'per_hour',
      totalHours: 100,
      totalValue: 15000,
    });
    expect(r.achievable).toBe(true);
    expect(r.thresholdBonus).toBeNull();
  });

  it('is not achievable when the required rate exceeds the realistic cap', () => {
    const r = calculatePushToNext({
      currentThreshold,
      nextThreshold,
      pointsToNext: 6000,
      avgDailyHours: 8,
      remainingWorkingDays: 3,
      paymentType: 'per_hour',
      totalHours: 100,
      totalValue: 15000,
    });
    // remainingWorkHours = 24; requiredRate = 156 + 6000/24 = 406 > 300
    expect(r.achievable).toBe(false);
    expect(r.totalPointsNeeded).toBeNull();
    expect(r.requiredRatePerHour).toBeNull();
    expect(r.thresholdBonus).toBeNull();
    expect(REALISTIC_MAX_RATE_PER_HOUR).toBe(300);
  });

  it('is not achievable when there is no next threshold', () => {
    const r = calculatePushToNext({
      currentThreshold,
      nextThreshold: null,
      pointsToNext: null,
      avgDailyHours: 8,
      remainingWorkingDays: 3,
      paymentType: 'per_hour',
      totalHours: 100,
      totalValue: 15000,
    });
    expect(r.achievable).toBe(false);
    expect(r.thresholdBonus).toBeNull();
  });

  it('is not achievable when there are no remaining working days', () => {
    const r = calculatePushToNext({
      currentThreshold,
      nextThreshold,
      pointsToNext: 300,
      avgDailyHours: 8,
      remainingWorkingDays: 0,
      paymentType: 'per_hour',
      totalHours: 100,
      totalValue: 15000,
    });
    expect(r.achievable).toBe(false);
  });
});
