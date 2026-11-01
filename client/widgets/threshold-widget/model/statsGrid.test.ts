import { describe, expect, it } from 'vitest';
import { statsGridClass } from './statsGrid';

describe('statsGridClass', () => {
  it('fits five items into one row on large screens', () => {
    expect(statsGridClass(5)).toContain('lg:grid-cols-5');
  });

  it('fits four items into one row on large screens', () => {
    expect(statsGridClass(4)).toContain('lg:grid-cols-4');
  });

  it('splits six items evenly', () => {
    expect(statsGridClass(6)).toContain('sm:grid-cols-3');
    expect(statsGridClass(6)).toContain('lg:grid-cols-6');
  });

  it('prefers an even split over a ragged one', () => {
    expect(statsGridClass(8)).toContain('lg:grid-cols-4');
  });

  it('always yields a known class set', () => {
    expect(statsGridClass(0)).toContain('lg:grid-cols-4');
    expect(statsGridClass(1)).toContain('grid-cols-2');
  });
});
