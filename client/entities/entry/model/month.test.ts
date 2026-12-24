import { describe, it, expect } from 'vitest';
import {
  isInLastThreeDaysOfMonth,
  remainingWorkingDays,
  currentMonthString,
  shiftMonth,
} from './month';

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
    expect(remainingWorkingDays('2026-07-28')).toBe(4);
  });

  it('excludes a Saturday that falls within the remaining range', () => {
    expect(remainingWorkingDays('2026-07-24')).toBe(7);
  });

  it('excludes the start date itself when it is a Saturday', () => {
    expect(remainingWorkingDays('2026-07-25')).toBe(6);
  });

  it('counts a Sunday as a working day', () => {
    expect(remainingWorkingDays('2026-07-26')).toBe(6);
  });
});
