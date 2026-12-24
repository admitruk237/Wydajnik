import { describe, expect, it } from 'vitest';
import { formatShiftLabel } from './shiftLabel';

describe('formatShiftLabel', () => {
  it('drops zero minutes so full-hour shifts stay short', () => {
    expect(formatShiftLabel('18:00', '02:00')).toBe('18–02');
  });

  it('keeps minutes when a shift does not start or end on the hour', () => {
    expect(formatShiftLabel('06:30', '14:00')).toBe('06:30–14');
  });
});
