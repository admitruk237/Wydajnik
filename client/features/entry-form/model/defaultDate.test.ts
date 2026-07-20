import { describe, it, expect, afterEach, vi } from 'vitest';
import { defaultDate } from './defaultDate';

describe('defaultDate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the previous calendar day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 17)); // July 17, 2026
    expect(defaultDate()).toBe('2026-07-16');
  });

  it('rolls back across a month boundary', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 1)); // Aug 1, 2026
    expect(defaultDate()).toBe('2026-07-31');
  });

  it('rolls back across a year boundary', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1)); // Jan 1, 2026
    expect(defaultDate()).toBe('2025-12-31');
  });
});
