import { dayBefore, monthDateRange, previousMonths } from './month.util';

describe('month.util', () => {
  it('lists previous calendar months across a year boundary', () => {
    expect(previousMonths('2026-02', 3)).toEqual(['2026-01', '2025-12', '2025-11']);
  });

  it('ends a month range on the last calendar day', () => {
    expect(monthDateRange('2028-02')).toEqual({ start: '2028-02-01', end: '2028-02-29' });
  });

  it('steps back across a year boundary', () => {
    expect(dayBefore('2027-01-01')).toBe('2026-12-31');
  });
});
