import { describe, it, expect } from 'vitest';
import {
  daysInMonth,
  isInLastSevenDaysOfMonth,
  currentMonthString,
  shiftMonth,
} from './month';

describe('daysInMonth', () => {
  it('returns 30 for June 2026', () => {
    expect(daysInMonth('2026-06')).toBe(30);
  });

  it('returns 28 for February 2026 (non-leap)', () => {
    expect(daysInMonth('2026-02')).toBe(28);
  });

  it('returns 29 for February 2028 (leap)', () => {
    expect(daysInMonth('2028-02')).toBe(29);
  });
});

describe('isInLastSevenDaysOfMonth', () => {
  it('is true for the last day of a 30-day month', () => {
    expect(isInLastSevenDaysOfMonth('2026-06-30')).toBe(true);
  });

  it('is true exactly 7 days from the end (day 24 of a 30-day month)', () => {
    expect(isInLastSevenDaysOfMonth('2026-06-24')).toBe(true);
  });

  it('is false 8 days from the end (day 23 of a 30-day month)', () => {
    expect(isInLastSevenDaysOfMonth('2026-06-23')).toBe(false);
  });

  it('handles 31-day months', () => {
    expect(isInLastSevenDaysOfMonth('2026-07-25')).toBe(true);
    expect(isInLastSevenDaysOfMonth('2026-07-24')).toBe(false);
  });

  it('handles February (28 days)', () => {
    expect(isInLastSevenDaysOfMonth('2026-02-22')).toBe(true);
    expect(isInLastSevenDaysOfMonth('2026-02-21')).toBe(false);
  });
});

describe('currentMonthString', () => {
  it('formats a Date as YYYY-MM', () => {
    expect(currentMonthString(new Date(2026, 5, 15))).toBe('2026-06');
    expect(currentMonthString(new Date(2026, 0, 1))).toBe('2026-01');
  });
});

describe('shiftMonth', () => {
  it('moves forward across a year boundary', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });

  it('moves backward across a year boundary', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });

  it('moves within the same year', () => {
    expect(shiftMonth('2026-06', 1)).toBe('2026-07');
    expect(shiftMonth('2026-06', -1)).toBe('2026-05');
  });
});
