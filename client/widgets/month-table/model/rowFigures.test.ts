import { describe, expect, it } from 'vitest';
import type { DailyEntryRow } from '@/entities/entry';
import { dayFigures } from './rowFigures';

function buildDay(totalValue: number): DailyEntryRow {
  return {
    id: '1',
    date: '2026-10-01',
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
      productivity: totalValue / 8,
      threshold: null,
      basePay: 0,
      nightBonus: 0,
      housingBonus: 0,
      overtimeBonus: 0,
      akordBonus: 0,
      dayOffWorkPay: 0,
      total: 100,
    },
  };
}

describe('dayFigures', () => {
  it('flags implausibly many points in a day', () => {
    expect(dayFigures(buildDay(3500)).hasSuspiciousPoints).toBe(true);
  });

  it('does not flag a normal day', () => {
    expect(dayFigures(buildDay(1200)).hasSuspiciousPoints).toBe(false);
  });
});
