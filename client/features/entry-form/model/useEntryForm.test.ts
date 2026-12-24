import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { mockOf } from '@/testing/mockOf';
import { useEntryForm } from './useEntryForm';
import * as entryApi from '@/entities/entry';
import { useScheduleQuery } from '@/entities/schedule';
import type { DailyEntryRow, MonthResponse } from '@/entities/entry';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/entities/entry', async () => {
  const actual = await vi.importActual<typeof entryApi>('@/entities/entry');
  return {
    ...actual,
    useMonthQuery: vi.fn(),
    useUpsertEntryMutation: vi.fn(),
  };
});

vi.mock('@/entities/schedule', () => ({
  useScheduleQuery: vi.fn(),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

function makeDay(overrides: Partial<DailyEntryRow> = {}): DailyEntryRow {
  return {
    id: 'd1',
    date: '2026-07-15',
    totalValue: 100,
    hoursWorked: 8,
    managerialHours: 0,
    nightHours: 0,
    overtimeDayHours: 0,
    overtimeNightHours: 0,
    startTime: '06:00',
    endTime: '14:00',
    isDayOffWork: false,
    dayOffHours: 0,
    scheduledShiftStart: null,
    scheduledShiftEnd: null,
    result: {
      productivity: null,
      threshold: null,
      basePay: 0,
      nightBonus: 0,
      housingBonus: 0,
      overtimeBonus: 0,
      akordBonus: 0,
      dayOffWorkPay: 0,
      total: 0,
    },
    ...overrides,
  };
}

function makeMonthResponse(days: DailyEntryRow[]): MonthResponse {
  return {
    days,
    monthly: {
      totalValue: 0,
      totalHours: 0,
      totalManagerialHours: 0,
      totalNightHours: 0,
      totalOvertimeDayHours: 0,
      totalOvertimeNightHours: 0,
      customBonusesTotal: 0,
      productivity: null,
      threshold: null,
      basePay: 0,
      nightBonus: 0,
      housingBonus: 0,
      overtimeBonus: 0,
      akordBonus: 0,
      total: 0,
      netTotal: null,
      totalDayOffHours: 0,
      dayOffWorkPay: 0,
      settlementPeriod: null,
      vacationHours: 0,
      childcareHours: 0,
      sickDays: 0,
      variableRate: 0,
      leaveSupplement: 0,
      sickDeduction: 0,
      sickPay: 0,
      forceMajeureHours: 0,
      forceMajeureDeduction: 0,
      forceMajeurePay: 0,
      dayOffPayoutTotal: 0,
      pendingDayOffPayouts: [],
    },
    widgets: {
      currentThreshold: null,
      nextThreshold: null,
      productivity: null,
      paymentType: 'per_hour',
      avgDailyHours: null,
      pointsBuffer: null,
      pointsBufferPerHour: null,
      pointsToNext: null,
    },
  };
}

describe('useEntryForm', () => {
  const onSaved = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useScheduleQuery).mockReturnValue(mockOf({ data: undefined }));
  });

  it('prefills start and end time from the scheduled shift of a new date', () => {
    vi.mocked(useScheduleQuery).mockReturnValue(
      mockOf({
        data: {
          days: [{ date: '2026-07-15', dayType: 'work', shiftStart: '22:00', shiftEnd: '06:00' }],
        },
      })
    );
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(mockOf({ data: makeMonthResponse([]) }));
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    expect(result.current.form.getValues('startTime')).toBe('22:00');
    expect(result.current.form.getValues('endTime')).toBe('06:00');
  });

  it('prefills start and end time from the most recent entry when there is no schedule', () => {
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(
      mockOf({
        data: makeMonthResponse([
          makeDay({ date: '2026-07-13', startTime: '07:00', endTime: '15:00' }),
        ]),
      })
    );
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    expect(result.current.form.getValues('startTime')).toBe('07:00');
    expect(result.current.form.getValues('endTime')).toBe('15:00');
  });

  it('prefills the form when the selected date already has an entry', () => {
    const existing = makeDay({
      date: '2026-07-15',
      totalValue: 250,
      startTime: '07:00',
      endTime: '15:00',
    });
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(
      mockOf({
        data: makeMonthResponse([existing]),
      })
    );
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    expect(result.current.form.getValues('totalValue')).toBe('250');
    expect(result.current.form.getValues('startTime')).toBe('07:00');
    expect(result.current.form.getValues('endTime')).toBe('15:00');
  });

  it('keeps values typed before the month data finishes loading', () => {
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(mockOf({ data: undefined }));
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
      })
    );

    const { result, rerender } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    act(() => {
      result.current.form.setValue('totalValue', '1200');
      result.current.form.setValue('startTime', '06:00');
      result.current.form.setValue('endTime', '14:00');
    });

    vi.mocked(entryApi.useMonthQuery).mockReturnValue(
      mockOf({
        data: makeMonthResponse([makeDay({ date: '2026-07-10' })]),
      })
    );
    rerender();

    expect(result.current.form.getValues('totalValue')).toBe('1200');
    expect(result.current.form.getValues('startTime')).toBe('06:00');
    expect(result.current.form.getValues('endTime')).toBe('14:00');
  });

  it("recomputes totalValue once month data loads, subtracting the prior days' total", () => {
    const priorDay = makeDay({ date: '2026-07-14', totalValue: 13000 });
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(
      mockOf({
        data: makeMonthResponse([priorDay]),
      })
    );
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    act(() => {
      result.current.handleCounterValueChange('14500');
    });

    expect(result.current.form.getValues('totalValue')).toBe('1500');
  });

  it('rejects a counter reading at or below the prior days total instead of overwriting totalValue', () => {
    const priorDay = makeDay({ date: '2026-07-14', totalValue: 13000 });
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(
      mockOf({
        data: makeMonthResponse([priorDay]),
      })
    );
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    act(() => {
      result.current.handleCounterValueChange('13000');
    });

    expect(result.current.form.getValues('totalValue')).toBe('');
    expect(result.current.form.getFieldState('totalValue').error?.message).toBe(
      'counterValueTooLow'
    );
  });

  it('saves directly when the value is not implausible', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(mockOf({ data: makeMonthResponse([]) }));
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    await act(async () => {
      await result.current.onValid({
        totalValue: 200,
        startTime: '06:00',
        endTime: '14:00',
        managerialHours: 0,
      });
    });

    expect(mutateAsync).toHaveBeenCalledWith({
      date: '2026-07-15',
      totalValue: 200,
      startTime: '06:00',
      endTime: '14:00',
      managerialHours: 0,
    });
    expect(onSaved).toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toBeNull();
  });

  it('routes an implausible value through the confirmation dialog instead of saving immediately', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(mockOf({ data: makeMonthResponse([]) }));
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    const suspiciousData = {
      totalValue: 4000,
      startTime: '06:00',
      endTime: '14:00',
      managerialHours: 0,
    };

    await act(async () => {
      await result.current.onValid(suspiciousData);
    });

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toEqual(suspiciousData);
  });

  it('confirming the suspicious value saves it', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(mockOf({ data: makeMonthResponse([]) }));
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    const suspiciousData = {
      totalValue: 4000,
      startTime: '06:00',
      endTime: '14:00',
      managerialHours: 0,
    };

    await act(async () => {
      await result.current.onValid(suspiciousData);
    });
    await act(async () => {
      await result.current.handleConfirmSuspiciousValue();
    });

    expect(mutateAsync).toHaveBeenCalledWith({ date: '2026-07-15', ...suspiciousData });
    expect(onSaved).toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toBeNull();
  });

  it('cancelling clears the pending value without saving', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(mockOf({ data: makeMonthResponse([]) }));
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    await act(async () => {
      await result.current.onValid({
        totalValue: 4000,
        startTime: '06:00',
        endTime: '14:00',
        managerialHours: 0,
      });
    });
    act(() => {
      result.current.handleCancelSuspiciousValue();
    });

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toBeNull();
  });

  it('does not carry saved managerial hours over to a date without an entry', () => {
    const monthData = makeMonthResponse([makeDay({ managerialHours: 2 })]);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue(mockOf({ data: monthData }));
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });
    expect(result.current.form.getValues('managerialHours')).toBe('2');

    act(() => {
      result.current.handleDateChange('2026-07-16');
    });
    expect(result.current.form.getValues('managerialHours')).toBe('');
  });
});
