import { getWorkingHoursNorm } from './working-hours-norm';

describe('getWorkingHoursNorm', () => {
  it('returns the official 2026 norm for each month', () => {
    expect(getWorkingHoursNorm(2026, 1)).toBe(160);
    expect(getWorkingHoursNorm(2026, 2)).toBe(160);
    expect(getWorkingHoursNorm(2026, 3)).toBe(176);
    expect(getWorkingHoursNorm(2026, 4)).toBe(168);
    expect(getWorkingHoursNorm(2026, 5)).toBe(160);
    expect(getWorkingHoursNorm(2026, 6)).toBe(168);
    expect(getWorkingHoursNorm(2026, 7)).toBe(184);
    expect(getWorkingHoursNorm(2026, 8)).toBe(160);
    expect(getWorkingHoursNorm(2026, 9)).toBe(176);
    expect(getWorkingHoursNorm(2026, 10)).toBe(176);
    expect(getWorkingHoursNorm(2026, 11)).toBe(160);
    expect(getWorkingHoursNorm(2026, 12)).toBe(160);
  });

  it('sums to the official annual total of 2008 hours', () => {
    const total = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].reduce(
      (sum, month) => sum + getWorkingHoursNorm(2026, month),
      0,
    );
    expect(total).toBe(2008);
  });

  it('falls back to the average annual hours for a year not in the table', () => {
    expect(getWorkingHoursNorm(2027, 1)).toBeCloseTo(167.33, 1);
  });
});
