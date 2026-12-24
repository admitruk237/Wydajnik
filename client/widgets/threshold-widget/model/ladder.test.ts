import type { Threshold } from '@/shared/types/pay';
import { describe, expect, it } from 'vitest';
import {
  buildLadderSegments,
  calculateActiveProgress,
  formatRate,
  findActiveIndex,
  resolveLadderMarker,
  sortThresholds,
} from './ladder';

const ladder: Threshold[] = [
  { level: 1, minValue: 100, maxValue: 119.99, rate: 0.03 },
  { level: 2, minValue: 120, maxValue: 139.99, rate: 0.04 },
  { level: 3, minValue: 140, maxValue: 159.99, rate: 0.05 },
];

describe('ladder', () => {
  it('keeps up to four decimals of a rate and trims trailing zeros', () => {
    expect(formatRate(0.0595)).toBe('0.0595');
    expect(formatRate(0.046)).toBe('0.046');
    expect(formatRate(0.05)).toBe('0.05');
  });

  it('sorts thresholds by their minimum value', () => {
    const sorted = sortThresholds([ladder[2], ladder[0], ladder[1]]);
    expect(sorted.map((threshold) => threshold.level)).toEqual([1, 2, 3]);
  });

  it('has no active level below the lowest one', () => {
    expect(findActiveIndex(ladder, 99)).toBeNull();
  });

  it('has no active level without productivity', () => {
    expect(findActiveIndex(ladder, null)).toBeNull();
  });

  it('picks the highest reached level', () => {
    expect(findActiveIndex(ladder, 120)).toBe(1);
    expect(findActiveIndex(ladder, 500)).toBe(2);
  });

  it('computes progress inside the active level', () => {
    expect(calculateActiveProgress(ladder, 1, 130)).toBeCloseTo(0.5, 1);
  });

  it('clamps progress to the 0..1 range', () => {
    expect(calculateActiveProgress(ladder, 2, 500)).toBe(1);
    expect(calculateActiveProgress(ladder, null, 50)).toBe(0);
  });

  it('builds a segment per level with the rate as caption', () => {
    const segments = buildLadderSegments(ladder, 'PLN');
    expect(segments).toHaveLength(3);
    expect(segments[1]).toEqual({ key: '2', label: '2', caption: '0.04 PLN' });
  });

  it('points to the first level when productivity is below the ladder', () => {
    expect(resolveLadderMarker(ladder, null, 90)).toEqual({
      kind: 'toNext',
      level: 1,
      delta: 10,
      rate: 0.03,
    });
  });

  it('points to the next level when one is reached', () => {
    expect(resolveLadderMarker(ladder, 0, 110)).toEqual({
      kind: 'toNext',
      level: 2,
      delta: 10,
      rate: 0.04,
    });
  });

  it('reports the top level', () => {
    expect(resolveLadderMarker(ladder, 2, 150)).toEqual({ kind: 'top' });
  });

  it('reports missing data without productivity', () => {
    expect(resolveLadderMarker(ladder, null, null)).toEqual({ kind: 'noData' });
  });
});
