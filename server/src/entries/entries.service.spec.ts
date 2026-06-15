import { EntriesService } from './entries.service';
import { CalculationService } from '../calculation/calculation.service';

describe('EntriesService.getMonth', () => {
  const calc = new CalculationService();

  const settings = {
    paymentType: 'per_hour',
    nightBonusEnabled: true,
    nightBonusRate: 5,
    housingBonusEnabled: true,
    housingBonusAmount: 20,
    thresholds: [
      { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
      { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
      { level: 3, minValue: 156, maxValue: 999, rate: 33 },
    ],
  };

  const repo = {
    find: jest.fn().mockResolvedValue([
      { id: 'e1', date: '2026-06-01', totalValue: 1400, hoursWorked: 9, nightHours: 2, housingApplies: true },
      { id: 'e2', date: '2026-06-02', totalValue: 1600, hoursWorked: 9, nightHours: 0, housingApplies: false },
    ]),
  } as any;

  const settingsService = { getForUser: jest.fn().mockResolvedValue(settings) } as any;

  it('returns per-day results + monthly summary + widgets', async () => {
    const svc = new EntriesService(repo, calc, settingsService);
    const result = await svc.getMonth('u1', '2026-06');
    expect(result.days).toHaveLength(2);
    expect(result.days[0].result.threshold?.level).toBe(2);
    expect(result.monthly.threshold?.level).toBe(3);
    expect(result.widgets.currentThreshold?.level).toBe(3);
  });
});
