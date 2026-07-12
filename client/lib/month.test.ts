import { describe, it, expect } from 'vitest';
import {
  daysInMonth,
  isInLastSevenDaysOfMonth,
  isInLastThreeDaysOfMonth,
  remainingWorkingDays,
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

describe('isInLastThreeDaysOfMonth', () => {
  it('is true for the last day of a 30-day month', () => {
    expect(isInLastThreeDaysOfMonth('2026-06-30')).toBe(true);
  });

  it('is true exactly 3 days from the end (day 28 of a 30-day month)', () => {
    expect(isInLastThreeDaysOfMonth('2026-06-28')).toBe(true);
  });

  it('is false 4 days from the end (day 27 of a 30-day month)', () => {
    expect(isInLastThreeDaysOfMonth('2026-06-27')).toBe(false);
  });
});

describe('remainingWorkingDays', () => {
  it('counts remaining days in July 2026 excluding Saturdays (none in range)', () => {
    // 2026-07-28 (Tue) through 2026-07-31 (Fri) — no Saturday in this range
    expect(remainingWorkingDays('2026-07-28')).toBe(4);
  });

  it('excludes a Saturday that falls within the remaining range', () => {
    // 2026-07-24 (Fri) through 2026-07-31 (Fri) — 8 days total, minus Sat 2026-07-25
    expect(remainingWorkingDays('2026-07-24')).toBe(7);
  });

  it('excludes the start date itself when it is a Saturday', () => {
    // 2026-07-25 (Sat) through 2026-07-31 (Fri) — 7 days total, minus the Saturday itself
    expect(remainingWorkingDays('2026-07-25')).toBe(6);
  });

  it('counts a Sunday as a working day', () => {
    // 2026-07-26 (Sun) through 2026-07-31 (Fri) — 6 days, no Saturday in range
    expect(remainingWorkingDays('2026-07-26')).toBe(6);
  });
});
