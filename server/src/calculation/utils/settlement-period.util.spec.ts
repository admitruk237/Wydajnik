import { getSettlementPeriodRange } from './settlement-period.util';

describe('getSettlementPeriodRange', () => {
  it('aligns a 3-month period to January and pays after the period ends', () => {
    const r = getSettlementPeriodRange('2026-11', 3);
    expect(r.startMonth).toBe('2026-10');
    expect(r.endMonth).toBe('2026-12');
    expect(r.months).toEqual(['2026-10', '2026-11', '2026-12']);
    expect(r.payoutAfter).toBe('2027-01-01');
  });

  it('returns the month itself for a 1-month period', () => {
    const r = getSettlementPeriodRange('2026-05', 1);
    expect(r.startMonth).toBe('2026-05');
    expect(r.endMonth).toBe('2026-05');
    expect(r.payoutAfter).toBe('2026-06-01');
  });

  it('covers the whole calendar year for a 12-month period', () => {
    const r = getSettlementPeriodRange('2026-07', 12);
    expect(r.startMonth).toBe('2026-01');
    expect(r.endMonth).toBe('2026-12');
    expect(r.months).toHaveLength(12);
    expect(r.payoutAfter).toBe('2027-01-01');
  });

  it('keeps the first quarter inside the year', () => {
    const r = getSettlementPeriodRange('2026-02', 3);
    expect(r.startMonth).toBe('2026-01');
    expect(r.endMonth).toBe('2026-03');
    expect(r.payoutAfter).toBe('2026-04-01');
  });

  it('aligns a 4-month period', () => {
    const r = getSettlementPeriodRange('2026-06', 4);
    expect(r.startMonth).toBe('2026-05');
    expect(r.endMonth).toBe('2026-08');
    expect(r.payoutAfter).toBe('2026-09-01');
  });
});
