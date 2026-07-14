import { describe, it, expect } from 'vitest';
import { computeEvenTickIndices, computeMaxTicksForWidth } from './ticks';

describe('computeMaxTicksForWidth', () => {
  it('fits as many labels as the width allows given label width and padding', () => {
    // 5 gaps of 40px fit in 200px -> 6 ticks
    expect(computeMaxTicksForWidth(200, 30, 10)).toBe(6);
  });

  it('never returns fewer than 2 ticks even when nothing fits', () => {
    expect(computeMaxTicksForWidth(10, 30, 10)).toBe(2);
    expect(computeMaxTicksForWidth(0, 30, 10)).toBe(2);
  });

  it('accounts for both label width and padding in the minimum gap', () => {
    expect(computeMaxTicksForWidth(100, 10, 10)).toBe(6); // gap 20 -> 5 gaps + 1
    expect(computeMaxTicksForWidth(100, 40, 10)).toBe(3); // gap 50 -> 2 gaps + 1
  });
});

describe('computeEvenTickIndices', () => {
  it('returns every index when there are fewer days than the tick budget', () => {
    expect(computeEvenTickIndices(4, 8)).toEqual([0, 1, 2, 3]);
  });

  it('always includes the first and last index', () => {
    const result = computeEvenTickIndices(30, 6);
    expect(result[0]).toBe(0);
    expect(result[result.length - 1]).toBe(29);
  });

  it('spaces ticks evenly across the range', () => {
    expect(computeEvenTickIndices(11, 6)).toEqual([0, 2, 4, 6, 8, 10]);
  });

  it('returns an empty array for no data', () => {
    expect(computeEvenTickIndices(0, 6)).toEqual([]);
  });

  it('falls back to every index when maxTicks is 1 or less', () => {
    expect(computeEvenTickIndices(3, 1)).toEqual([0, 1, 2]);
  });
});
