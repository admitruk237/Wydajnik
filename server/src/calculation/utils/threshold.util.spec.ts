import { findThreshold } from './threshold.util';

const thresholds = [
  { level: 1, minValue: 0, maxValue: 99.99, rate: 25 },
  { level: 2, minValue: 100, maxValue: 145.99, rate: 28 },
  { level: 3, minValue: 146, maxValue: 155.99, rate: 30 },
  { level: 4, minValue: 156, maxValue: 999, rate: 33 },
];

describe('findThreshold', () => {
  it('finds the containing threshold', () => {
    expect(findThreshold(155.55, thresholds)?.level).toBe(3);
  });

  it('clamps to highest when above all', () => {
    expect(findThreshold(5000, thresholds)?.level).toBe(4);
  });

  it('returns null when below the lowest min', () => {
    const high = [{ level: 2, minValue: 100, maxValue: 200, rate: 28 }];
    expect(findThreshold(50, high)).toBeNull();
  });
});
