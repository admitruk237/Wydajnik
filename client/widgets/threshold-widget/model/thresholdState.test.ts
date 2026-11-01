import { describe, expect, it } from 'vitest';
import { isAkordThresholdsMissing } from './thresholdState';

const configured = [
  { rate: 0 },
  { rate: 0.03 },
];

describe('thresholdState', () => {
  it('reports missing thresholds for umowa without any threshold', () => {
    expect(isAkordThresholdsMissing('umowa_o_prace', [])).toBe(true);
  });

  it('reports missing thresholds when every threshold pays nothing', () => {
    expect(isAkordThresholdsMissing('umowa_o_prace', [{ rate: 0 }])).toBe(true);
  });

  it('does not report missing thresholds when a paying threshold exists, even with no entries', () => {
    expect(isAkordThresholdsMissing('umowa_o_prace', configured)).toBe(false);
  });

  it('waits for thresholds to load before reporting', () => {
    expect(isAkordThresholdsMissing('umowa_o_prace', undefined)).toBe(false);
  });

  it('does not report missing thresholds for other employment types', () => {
    expect(isAkordThresholdsMissing('zlecenie', [])).toBe(false);
  });
});
