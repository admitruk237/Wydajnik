import { describe, it, expect } from 'vitest';
import { computeEvenTickIndices } from './ticks';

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
