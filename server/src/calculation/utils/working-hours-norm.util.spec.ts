import { getWorkingHoursNorm } from './working-hours-norm.util';

describe('getWorkingHoursNorm', () => {
  it('returns the official 2026 norm for each month', () => {
    expect(getWorkingHoursNorm('2026-01')).toBe(160);
    expect(getWorkingHoursNorm('2026-02')).toBe(160);
    expect(getWorkingHoursNorm('2026-03')).toBe(176);
    expect(getWorkingHoursNorm('2026-04')).toBe(168);
    expect(getWorkingHoursNorm('2026-05')).toBe(160);
    expect(getWorkingHoursNorm('2026-06')).toBe(168);
    expect(getWorkingHoursNorm('2026-07')).toBe(184);
    expect(getWorkingHoursNorm('2026-08')).toBe(160);
    expect(getWorkingHoursNorm('2026-09')).toBe(176);
    expect(getWorkingHoursNorm('2026-10')).toBe(176);
    expect(getWorkingHoursNorm('2026-11')).toBe(160);
    expect(getWorkingHoursNorm('2026-12')).toBe(160);
  });

  it('sums to the official annual total of 2008 hours', () => {
    const total = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].reduce(
      (sum, month) => sum + getWorkingHoursNorm(`2026-${month}`),
      0,
    );
    expect(total).toBe(2008);
  });

  it('falls back to the average annual hours for a year not in the table', () => {
    expect(getWorkingHoursNorm('2027-01')).toBeCloseTo(167.33, 1);
  });
});
