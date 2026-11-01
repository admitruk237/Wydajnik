import { describe, it, expect } from 'vitest';
import { getOptimalTicks } from './ticks';

const DAY_MS = 24 * 60 * 60 * 1000;
const day = (n: number) => new Date(2026, 6, n).getTime(); // July 2026

describe('getOptimalTicks', () => {
  it('returns just min/max when the chart is too narrow to matter', () => {
    expect(getOptimalTicks(30, day(1), day(31), 10, false, false)).toEqual([day(1), day(31)]);
  });

  it('always includes the first and last day', () => {
    const ticks = getOptimalTicks(800, day(1), day(31), 20, false, false);
    expect(ticks[0]).toBe(day(1));
    expect(ticks[ticks.length - 1]).toBe(day(31));
  });

  it('returns a single tick when the month has a single day', () => {
    expect(getOptimalTicks(800, day(5), day(5), 1, false, false)).toEqual([day(5)]);
  });

  it('spaces ticks by an identical whole-day step, except possibly the first gap', () => {
    // Ticks are stepped backward from the last day by a fixed step, so every
    // gap is exactly that step apart except the first one, which absorbs
    // whatever remainder is left once the earliest tick is clamped to the
    // first real day.
    const ticks = getOptimalTicks(800, day(1), day(31), 20, false, false);
    const gaps = ticks.slice(1).map((t, i) => t - ticks[i]);
    const regularGaps = gaps.slice(1);
    expect(new Set(regularGaps).size).toBe(1);
    expect(gaps[0]).toBeLessThanOrEqual(regularGaps[0]);
  });

  it('uses fewer ticks on mobile and even fewer on small mobile', () => {
    const desktop = getOptimalTicks(800, day(1), day(31), 20, false, false);
    const mobile = getOptimalTicks(800, day(1), day(31), 20, true, false);
    const smallMobile = getOptimalTicks(800, day(1), day(31), 20, true, true);
    expect(mobile.length).toBeLessThan(desktop.length);
    expect(smallMobile.length).toBeLessThan(mobile.length);
  });

  it('drops a second tick that would land too close to the first', () => {
    // 2-day span with a large tick budget: naive stepping could cram a tick
    // right next to day 1.
    const ticks = getOptimalTicks(800, day(1), day(3), 3, false, false);
    if (ticks.length > 1) {
      expect(ticks[1] - ticks[0]).toBeGreaterThanOrEqual(DAY_MS / 2);
    }
  });

  it('never produces a tick before the first real day, even when stepping back overshoots by more than one step', () => {
    // Regression: a 13-day span against the 10-tick desktop budget steps
    // back in 2-day increments, which used to leave 2-3 ticks stranded
    // before day 1 (e.g. 30.06 showing up before 01.07) because only the
    // very first offending tick was clamped/removed.
    const ticks = getOptimalTicks(1200, day(1), day(14), 14, false, false);
    expect(Math.min(...ticks)).toBe(day(1));
    expect(ticks.every((t) => t >= day(1))).toBe(true);
  });
});
