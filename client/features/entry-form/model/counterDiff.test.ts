import { describe, it, expect } from 'vitest';
import { sumPriorDaysTotal, computeCounterDiff, isCounterValueValid } from './counterDiff';
import type { DailyEntryRow } from '@/entities/entry';

function makeDay(date: string, totalValue: number): DailyEntryRow {
  return {
    id: date,
    date,
    totalValue,
    hoursWorked: 8,
    managerialHours: 0,
    nightHours: 0,
    overtimeDayHours: 0,
    overtimeNightHours: 0,
    startTime: '06:00',
    endTime: '14:00',
    isDayOffWork: false,
    dayOffHours: 0,
    scheduledShiftStart: null,
    scheduledShiftEnd: null,
    result: {
      productivity: null,
      threshold: null,
      basePay: 0,
      nightBonus: 0,
      housingBonus: 0,
      overtimeBonus: 0,
      akordBonus: 0,
      dayOffWorkPay: 0,
      total: 0,
    },
  };
}

describe('sumPriorDaysTotal', () => {
  it('sums totalValue only for days before the given date', () => {
    const days = [makeDay('2026-07-15', 100), makeDay('2026-07-16', 50), makeDay('2026-07-17', 30)];
    expect(sumPriorDaysTotal(days, '2026-07-17')).toBe(150);
  });

  it('returns 0 when there are no prior days', () => {
    const days = [makeDay('2026-07-17', 30)];
    expect(sumPriorDaysTotal(days, '2026-07-01')).toBe(0);
  });

  it('ignores days on or after the given date', () => {
    const days = [makeDay('2026-07-17', 30), makeDay('2026-07-18', 40)];
    expect(sumPriorDaysTotal(days, '2026-07-17')).toBe(0);
  });

  it('counts a summary row (null startTime/endTime) like any other day', () => {
    const summaryDay: DailyEntryRow = {
      ...makeDay('2026-07-01', 1200),
      startTime: null,
      endTime: null,
    };
    const days = [summaryDay, makeDay('2026-07-15', 100)];
    expect(sumPriorDaysTotal(days, '2026-07-16')).toBe(1300);
  });
});

describe('computeCounterDiff', () => {
  it('returns the difference when the counter is greater than the prior total', () => {
    expect(computeCounterDiff(48350, 48200)).toBe(150);
  });

  it('returns the full counter value when there is no prior total', () => {
    expect(computeCounterDiff(150, 0)).toBe(150);
  });
});

describe('isCounterValueValid', () => {
  it('returns true when the counter is greater than the prior total', () => {
    expect(isCounterValueValid(48350, 48200)).toBe(true);
  });

  it('returns false when the counter equals the prior total', () => {
    expect(isCounterValueValid(48200, 48200)).toBe(false);
  });

  it('returns false when the counter is less than the prior total', () => {
    expect(isCounterValueValid(120, 48200)).toBe(false);
  });
});
