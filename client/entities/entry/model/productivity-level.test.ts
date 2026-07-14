import { describe, it, expect } from 'vitest';
import {
  getProductivityLevel,
  productivityLevelClass,
  PRODUCTIVITY_LOW_MAX,
  PRODUCTIVITY_HIGH_MIN,
} from './productivity-level';

describe('getProductivityLevel', () => {
  it('treats null as normal (no entry yet, nothing to flag)', () => {
    expect(getProductivityLevel(null)).toBe('normal');
  });

  it('is low at and below the low threshold', () => {
    expect(getProductivityLevel(0)).toBe('low');
    expect(getProductivityLevel(PRODUCTIVITY_LOW_MAX)).toBe('low');
  });

  it('is normal between the two thresholds', () => {
    expect(getProductivityLevel(PRODUCTIVITY_LOW_MAX + 0.01)).toBe('normal');
    expect(getProductivityLevel(170)).toBe('normal');
    expect(getProductivityLevel(PRODUCTIVITY_HIGH_MIN)).toBe('normal');
  });

  it('is high above the high threshold', () => {
    expect(getProductivityLevel(PRODUCTIVITY_HIGH_MIN + 0.01)).toBe('high');
    expect(getProductivityLevel(300)).toBe('high');
  });
});

describe('productivityLevelClass', () => {
  it('has no special class for low (falls back to the default text color)', () => {
    expect(productivityLevelClass('low')).toBeUndefined();
  });

  it('colors normal and high distinctly', () => {
    expect(productivityLevelClass('normal')).toContain('text-success');
    expect(productivityLevelClass('high')).toContain('text-destructive');
  });
});
