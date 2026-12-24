import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { mockOf } from '@/testing/mockOf';
import { toast } from 'sonner';
import { useProfileForm } from './useProfileForm';
import { useSettingsQuery, useUpdateSettingsMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/entities/settings', () => ({
  useSettingsQuery: vi.fn(),
  useUpdateSettingsMutation: vi.fn(),
}));

vi.mock('@/entities/contract-settings', () => ({
  useContractSettingsQuery: vi.fn(),
  useUpdateContractSettingsMutation: vi.fn(),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

const baseSettings = {
  productivityMeasure: 'points' as const,
  paymentType: 'per_hour' as const,
  currency: 'PLN',
  employmentType: 'zlecenie' as const,
  nightBonusEnabled: false,
  nightBonusRate: 0,
  agencyPaysVacation: false,
  vacationHourlyRate: 0,
  agencyPaysSickLeave: false,
  sickLeavePercent: 80,
  housingBonusEnabled: false,
  housingBonusAmount: 0,
  language: 'uk',
  thresholds: [{ level: 1, minValue: 0, maxValue: 145.99, rate: 28 }],
};

const baseContractSettings = {
  monthlySalary: 5000,
  minimumWage: 4666,
  isUnder26: false,
  ppkEnabled: false,
  elevatedTaxCosts: false,
  akordThresholds: [{ level: 1, minValue: 0, maxValue: 99.99, rate: 0 }],
  customBonuses: [],
};

describe('useProfileForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useContractSettingsQuery).mockReturnValue(mockOf({ data: undefined }));
    vi.mocked(useUpdateSettingsMutation).mockReturnValue(
      mockOf({
        mutate: vi.fn(),
        mutateAsync: vi.fn(),
      })
    );
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue(
      mockOf({
        mutateAsync: vi.fn(),
      })
    );
  });

  it('prefills the form from settings query data', () => {
    vi.mocked(useSettingsQuery).mockReturnValue(mockOf({ data: baseSettings, isPending: false }));

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    expect(result.current.form.getValues('productivityMeasure')).toBe('points');
    expect(result.current.form.getValues('thresholds')).toEqual([
      { minValue: '0', maxValue: '145.99', rate: '28' },
    ]);
  });

  it('prefills the contract form from contract settings query data', () => {
    vi.mocked(useSettingsQuery).mockReturnValue(
      mockOf({
        data: { ...baseSettings, employmentType: 'umowa_o_prace' },
        isPending: false,
      })
    );
    vi.mocked(useContractSettingsQuery).mockReturnValue(mockOf({ data: baseContractSettings }));

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    expect(result.current.contractForm.getValues('monthlySalary')).toBe('5000');
    expect(result.current.contractForm.getValues('akordThresholds')).toEqual([
      { minValue: '0', maxValue: '99.99', rate: '0' },
    ]);
  });

  it('addRow stops appending once MAX_THRESHOLDS is reached', () => {
    vi.mocked(useSettingsQuery).mockReturnValue(mockOf({ data: baseSettings, isPending: false }));

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    expect(result.current.thresholdRows.fields).toHaveLength(1);

    for (let i = 0; i < 15; i++) {
      act(() => {
        result.current.thresholdRows.addRow();
      });
    }

    expect(result.current.thresholdRows.fields).toHaveLength(12);
  });

  it('handleEmploymentTypeChange mutates the employment type', () => {
    vi.mocked(useSettingsQuery).mockReturnValue(mockOf({ data: baseSettings, isPending: false }));
    const mutate = vi.fn();
    vi.mocked(useUpdateSettingsMutation).mockReturnValue(mockOf({ mutate, mutateAsync: vi.fn() }));

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    act(() => {
      result.current.handleEmploymentTypeChange('umowa_o_prace');
    });

    expect(mutate).toHaveBeenCalledWith({ employmentType: 'umowa_o_prace' });
  });

  it('onValid saves settings and shows a success toast', async () => {
    vi.mocked(useSettingsQuery).mockReturnValue(mockOf({ data: baseSettings, isPending: false }));
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue(mockOf({ mutate: vi.fn(), mutateAsync }));

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    await act(async () => {
      await result.current.onValid({
        productivityMeasure: 'points',
        paymentType: 'per_hour',
        nightBonusEnabled: true,
        nightBonusRate: 5,
        housingBonusEnabled: false,
        housingBonusAmount: 10,
        agencyPaysVacation: false,
        vacationHourlyRate: undefined,
        agencyPaysSickLeave: false,
        sickLeavePercent: undefined,
        thresholds: [
          { minValue: 0, maxValue: 145.99, rate: 28 },
          { minValue: 146, maxValue: 200, rate: 30 },
        ],
      });
    });

    expect(mutateAsync).toHaveBeenCalledWith({
      productivityMeasure: 'points',
      paymentType: 'per_hour',
      nightBonusEnabled: true,
      nightBonusRate: 5,
      housingBonusEnabled: false,
      housingBonusAmount: 0,
      agencyPaysVacation: false,
      vacationHourlyRate: 0,
      agencyPaysSickLeave: false,
      thresholds: [
        { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
        { level: 2, minValue: 146, maxValue: 200, rate: 30 },
      ],
    });
    expect(toast.success).toHaveBeenCalledWith('saveSuccess');
  });

  it('onValidContract saves contract settings and shows a success toast', async () => {
    vi.mocked(useSettingsQuery).mockReturnValue(mockOf({ data: baseSettings, isPending: false }));
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue(mockOf({ mutateAsync }));

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    await act(async () => {
      await result.current.onValidContract({
        monthlySalary: 5000,
        minimumWage: 4666,
        isUnder26: false,
        ppkEnabled: false,
        elevatedTaxCosts: false,
        akordThresholds: [
          { minValue: 0, maxValue: 99.99, rate: 0 },
          { minValue: 100, maxValue: 150, rate: 5 },
        ],
      });
    });

    expect(mutateAsync).toHaveBeenCalledWith({
      monthlySalary: 5000,
      minimumWage: 4666,
      isUnder26: false,
      ppkEnabled: false,
      elevatedTaxCosts: false,
      akordThresholds: [
        { level: 1, minValue: 0, maxValue: 99.99, rate: 0 },
        { level: 2, minValue: 100, maxValue: 150, rate: 5 },
      ],
    });
    expect(toast.success).toHaveBeenCalledWith('saveSuccess');
  });
});
