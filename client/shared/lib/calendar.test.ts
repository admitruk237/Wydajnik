import { describe, expect, it } from 'vitest';
import { isWorkingWeekday, mondayFirstWeekday, monthDates } from './calendar';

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
