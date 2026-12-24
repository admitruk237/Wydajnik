import { buildDefaultSettings } from './default-settings.factory';

describe('buildDefaultSettings', () => {
  it('creates PLN per-hour defaults with a starter threshold table', () => {
    const s = buildDefaultSettings();
    expect(s.currency).toBe('PLN');
    expect(s.paymentType).toBe('per_hour');
    expect(s.productivityMeasure).toBe('points');
    expect(s.thresholds.length).toBeGreaterThanOrEqual(1);
    expect(s.thresholds[0].level).toBe(1);
  });
});
