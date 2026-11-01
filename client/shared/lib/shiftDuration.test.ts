import { describe, expect, it } from 'vitest';
import { getShiftDuration } from './shiftDuration';

describe('getShiftDuration', () => {
  it('counts a day shift without night hours', () => {
    expect(getShiftDuration('08:00', '16:00')).toEqual({ totalHours: 8, nightHours: 0 });
  });

  it('counts the evening part after 22:00 as night', () => {
    expect(getShiftDuration('14:00', '23:30')).toEqual({ totalHours: 9.5, nightHours: 1.5 });
  });

  it('handles a shift crossing midnight', () => {
    expect(getShiftDuration('18:00', '06:00')).toEqual({ totalHours: 12, nightHours: 8 });
  });

  it('counts the early-morning part before 06:00 as night', () => {
    expect(getShiftDuration('04:00', '12:00')).toEqual({ totalHours: 8, nightHours: 2 });
  });

  it('returns null for empty, partial or equal times', () => {
    expect(getShiftDuration(null, '16:00')).toBeNull();
    expect(getShiftDuration('08:', '16:00')).toBeNull();
    expect(getShiftDuration('08:00', '08:00')).toBeNull();
  });
});
