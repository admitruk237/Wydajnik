import { describe, it, expect } from 'vitest';
import {
  formatCurrency,
  formatNumber,
  formatHours,
  formatAxisDate,
  formatShortDateFromTs,
  dateStrToTs,
  splitHoursMinutes,
} from './format';

describe('formatCurrency', () => {
  it('formats a positive number with two decimals and PLN suffix', () => {
    expect(formatCurrency(1234.5)).toBe('1234.50 PLN');
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe('0.00 PLN');
  });

  it('rounds to two decimals', () => {
    expect(formatCurrency(99.999)).toBe('100.00 PLN');
  });

  it('formats negative numbers', () => {
    expect(formatCurrency(-5.5)).toBe('-5.50 PLN');
  });
});

describe('formatNumber', () => {
  it('formats with up to two decimals, trimming trailing zeros', () => {
    expect(formatNumber(155.5)).toBe('155.5');
    expect(formatNumber(155)).toBe('155');
    expect(formatNumber(155.55)).toBe('155.55');
  });

  it('returns a dash for null', () => {
    expect(formatNumber(null)).toBe('—');
  });
});

describe('formatHours', () => {
  it('formats hours with one decimal', () => {
    expect(formatHours(8)).toBe('8.0');
    expect(formatHours(7.25)).toBe('7.3');
  });
});

describe('formatAxisDate', () => {
  it('formats a timestamp as day.month', () => {
    expect(formatAxisDate(dateStrToTs('2026-07-01'))).toBe('01.07');
    expect(formatAxisDate(dateStrToTs('2026-12-31'))).toBe('31.12');
  });

  it('returns an empty string instead of throwing for a non-finite timestamp', () => {
    expect(formatAxisDate(NaN)).toBe('');
    expect(formatAxisDate(Number.NaN)).toBe('');
  });
});

describe('formatShortDateFromTs', () => {
  it('returns an empty string instead of throwing for a non-finite timestamp', () => {
    expect(formatShortDateFromTs(NaN, 'uk')).toBe('');
  });
});

describe('dateStrToTs', () => {
  it('round-trips to the same calendar date', () => {
    const ts = dateStrToTs('2026-07-01');
    const date = new Date(ts);
    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(6);
    expect(date.getDate()).toBe(1);
  });
});

describe('splitHoursMinutes', () => {
  it('splits a decimal hours value into whole hours and minutes', () => {
    expect(splitHoursMinutes(6.9)).toEqual({ hours: 6, minutes: 54 });
  });

  it('returns zero for zero hours', () => {
    expect(splitHoursMinutes(0)).toEqual({ hours: 0, minutes: 0 });
  });

  it('rolls minutes over into an extra hour when rounding reaches 60', () => {
    expect(splitHoursMinutes(1.999)).toEqual({ hours: 2, minutes: 0 });
  });

  it('handles whole hours with no remainder', () => {
    expect(splitHoursMinutes(8)).toEqual({ hours: 8, minutes: 0 });
  });
});
