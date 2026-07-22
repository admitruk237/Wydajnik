import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { useEntryForm } from './useEntryForm';
import * as entryApi from '@/entities/entry';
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
    nightHours: 0,
    overtimeDayHours: 0,
    overtimeNightHours: 0,
    startTime: '06:00',
    endTime: '14:00',
    result: {
      productivity: null,
      threshold: null,
      basePay: 0,
      nightBonus: 0,
      housingBonus: 0,
      overtimeBonus: 0,
      akordBonus: 0,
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
  });

  it('prefills the form when the selected date already has an entry', () => {
    const existing = makeDay({
      date: '2026-07-15',
      totalValue: 250,
      startTime: '07:00',
      endTime: '15:00',
    });
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({
      data: makeMonthResponse([existing]),
    } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    expect(result.current.form.getValues('totalValue')).toBe('250');
    expect(result.current.form.getValues('startTime')).toBe('07:00');
    expect(result.current.form.getValues('endTime')).toBe('15:00');
  });

  it("recomputes totalValue once month data loads, subtracting the prior days' total", () => {
    const priorDay = makeDay({ date: '2026-07-14', totalValue: 13000 });
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({
      data: makeMonthResponse([priorDay]),
    } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    act(() => {
      result.current.handleCounterValueChange('14500');
    });

    expect(result.current.form.getValues('totalValue')).toBe('1500');
  });

  it('rejects a counter reading at or below the prior days total instead of overwriting totalValue', () => {
    const priorDay = makeDay({ date: '2026-07-14', totalValue: 13000 });
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({
      data: makeMonthResponse([priorDay]),
    } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    act(() => {
      result.current.handleCounterValueChange('13000');
    });

    expect(result.current.form.getValues('totalValue')).toBe('');
    expect(result.current.form.getFieldState('totalValue').error?.message).toBe(
      'counterValueTooLow',
    );
  });

  it('saves directly when the value is not implausible', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({ data: makeMonthResponse([]) } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    await act(async () => {
      await result.current.onValid({
        date: '2026-07-15',
        totalValue: 200,
        startTime: '06:00',
        endTime: '14:00',
      });
    });

    expect(mutateAsync).toHaveBeenCalledWith({
      date: '2026-07-15',
      totalValue: 200,
      startTime: '06:00',
      endTime: '14:00',
    });
    expect(onSaved).toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toBeNull();
  });

  it('routes an implausible value through the confirmation dialog instead of saving immediately', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({ data: makeMonthResponse([]) } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    const suspiciousData = {
      date: '2026-07-15',
      totalValue: 4000,
      startTime: '06:00',
      endTime: '14:00',
    };

    await act(async () => {
      await result.current.onValid(suspiciousData);
    });

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toEqual(suspiciousData);
  });

  it('confirming the suspicious value saves it', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({ data: makeMonthResponse([]) } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    const suspiciousData = {
      date: '2026-07-15',
      totalValue: 4000,
      startTime: '06:00',
      endTime: '14:00',
    };

    await act(async () => {
      await result.current.onValid(suspiciousData);
    });
    await act(async () => {
      await result.current.handleConfirmSuspiciousValue();
    });

    expect(mutateAsync).toHaveBeenCalledWith(suspiciousData);
    expect(onSaved).toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toBeNull();
  });

  it('cancelling clears the pending value without saving', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({ data: makeMonthResponse([]) } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    await act(async () => {
      await result.current.onValid({
        date: '2026-07-15',
        totalValue: 4000,
        startTime: '06:00',
        endTime: '14:00',
      });
    });
    act(() => {
      result.current.handleCancelSuspiciousValue();
    });

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toBeNull();
  });
});
