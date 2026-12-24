import { describe, expect, it } from 'vitest';
import { daysInMonth, isWorkingWeekday, mondayFirstWeekday, monthDates, monthOf } from './calendar';

describe('calendar', () => {
  it('lists every day of a month', () => {
    expect(monthDates('2026-02')).toHaveLength(28);
    expect(monthDates('2026-11')[29]).toBe('2026-11-30');
  });

  it('counts weekdays from Monday', () => {
    expect(mondayFirstWeekday('2026-11-02')).toBe(0);
    expect(mondayFirstWeekday('2026-11-01')).toBe(6);
  });

  it('treats Monday to Friday as working weekdays', () => {
    expect(isWorkingWeekday('2026-11-06')).toBe(true);
    expect(isWorkingWeekday('2026-11-07')).toBe(false);
  });
});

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

describe('monthOf', () => {
  it('returns the month part of a date', () => {
    expect(monthOf('2026-07-15')).toBe('2026-07');
  });
});
