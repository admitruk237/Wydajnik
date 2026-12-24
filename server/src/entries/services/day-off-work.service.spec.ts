import { BadRequestException, NotFoundException } from '@nestjs/common';
import { buildEntriesServices, type PlannedDay, type StoredEntry } from '../testing/build-entries-services';

describe('DayOffWorkService.markPaid', () => {
  const contractSettings = {
    monthlySalary: 5040,
    minimumWage: 4806,
    isUnder26: false,
    ppkEnabled: false,
    elevatedTaxCosts: false,
    settlementPeriodMonths: 3,
    akordThresholds: [{ level: 1, minValue: 0, maxValue: 999999, rate: 0 }],
    customBonuses: [],
  };
  const settings = { employmentType: 'umowa_o_prace' };
  const clickedAt = new Date(2027, 0, 15);
  const novemberPay = (5040 / 160) * 2 * 8;

  const planned: PlannedDay[] = [
    { date: '2026-10-10', dayType: 'off' },
    { date: '2026-11-03', dayType: 'off' },
    { date: '2026-11-04', dayType: 'work', shiftStart: '08:00', shiftEnd: '16:00' },
  ];

  function buildStored(): StoredEntry[] {
    return [
      { id: 'e3', date: '2026-10-10', totalValue: 0, startTime: '08:00:00', endTime: '12:00:00' },
      { id: 'e1', date: '2026-11-03', totalValue: 0, startTime: '08:00:00', endTime: '16:00:00' },
      { id: 'e2', date: '2026-11-04', totalValue: 0, startTime: '08:00:00', endTime: '18:00:00' },
    ];
  }

  it('marks a day off as paid into the month before the click and adds it to that month', async () => {
    const { dayOffWorkService, monthSummaryService } = buildEntriesServices({
      stored: buildStored(),
      planned,
      settings,
      contractSettings,
    });

    await expect(dayOffWorkService.markPaid('u1', 'e1', clickedAt)).resolves.toEqual({
      paidMonth: '2026-12',
      amount: novemberPay,
    });

    const { monthly } = await monthSummaryService.getMonth('u1', '2026-12');
    expect(monthly.dayOffPayoutTotal).toBe(novemberPay);
    expect(monthly.pendingDayOffPayouts.map(({ entryId }) => entryId)).toEqual(['e3']);
    await expect(dayOffWorkService.markPaid('u1', 'e1', clickedAt)).rejects.toThrow(BadRequestException);
  });

  it('rejects an entry that is not work on a day off', async () => {
    const { dayOffWorkService } = buildEntriesServices({
      stored: buildStored(),
      planned,
      settings,
      contractSettings,
    });
    await expect(dayOffWorkService.markPaid('u1', 'e2', clickedAt)).rejects.toThrow(BadRequestException);
  });

  it('rejects an unknown entry', async () => {
    const { dayOffWorkService } = buildEntriesServices({ settings, contractSettings });
    await expect(dayOffWorkService.markPaid('u1', 'missing', clickedAt)).rejects.toThrow(NotFoundException);
  });

  it('rejects a user without an employment contract', async () => {
    const { dayOffWorkService } = buildEntriesServices({ settings: { employmentType: 'zlecenie' } });
    await expect(dayOffWorkService.markPaid('u1', 'e1', clickedAt)).rejects.toThrow(BadRequestException);
  });
});
