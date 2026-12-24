import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { mockOf } from '@/testing/mockOf';
import { useOnboardingWizard } from './useOnboardingWizard';
import { useUpdateSettingsMutation, useCompleteOnboardingMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
import { useRouter } from '@/shared/i18n/navigation';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/shared/i18n/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('@/entities/settings', () => ({
  useUpdateSettingsMutation: vi.fn(),
  useCompleteOnboardingMutation: vi.fn(),
}));

vi.mock('@/entities/contract-settings', () => ({
  useContractSettingsQuery: vi.fn(),
  useUpdateContractSettingsMutation: vi.fn(),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useOnboardingWizard', () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue(mockOf({ replace }));
    vi.mocked(useContractSettingsQuery).mockReturnValue(mockOf({ data: undefined }));
    vi.mocked(useUpdateSettingsMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));
    vi.mocked(useCompleteOnboardingMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue(mockOf({ mutateAsync: vi.fn() }));
  });

  it('starts on the employment type step of a two step flow', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    expect(result.current.step).toBe(1);
    expect(result.current.stage).toBe('employmentType');
    expect(result.current.totalSteps).toBe(2);
  });

  it('choosing zlecenie goes to the defaults summary', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.chooseEmploymentType('zlecenie');
    });

    expect(result.current.step).toBe(2);
    expect(result.current.stage).toBe('zlecenieDefaults');
    expect(result.current.totalSteps).toBe(2);
  });

  it('choosing umowa o prace goes to the salary step', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.chooseEmploymentType('umowa_o_prace');
    });

    expect(result.current.step).toBe(2);
    expect(result.current.stage).toBe('umowaSalary');
    expect(result.current.totalSteps).toBe(2);
  });

  it('zlecenie finish on the defaults summary submits the default settings', async () => {
    const updateSettings = vi.fn().mockResolvedValue(undefined);
    const completeOnboarding = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue(mockOf({ mutateAsync: updateSettings }));
    vi.mocked(useCompleteOnboardingMutation).mockReturnValue(
      mockOf({
        mutateAsync: completeOnboarding,
      })
    );
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.chooseEmploymentType('zlecenie');
    });
    act(() => {
      result.current.finish();
    });

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(updateSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        employmentType: 'zlecenie',
        productivityMeasure: 'points',
        paymentType: 'per_hour',
        nightBonusEnabled: false,
        housingBonusEnabled: false,
        thresholds: [
          { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
          { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
          { level: 3, minValue: 156, maxValue: 999, rate: 33 },
        ],
      })
    );
    expect(completeOnboarding).toHaveBeenCalled();
  });

  it('zlecenie detailed path has six steps and stops at the last one', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.chooseEmploymentType('zlecenie');
    });
    act(() => {
      result.current.startDetailed();
    });

    expect(result.current.totalSteps).toBe(6);
    expect(result.current.step).toBe(2);
    expect(result.current.stage).toBe('measure');

    const expectedStages = ['payment', 'nightBonus', 'housingBonus', 'thresholds', 'thresholds'];
    expectedStages.forEach((expectedStage) => {
      act(() => {
        result.current.next();
      });
      expect(result.current.stage).toBe(expectedStage);
    });
    expect(result.current.step).toBe(6);
  });

  it('back from the first detailed step returns to the defaults summary', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.chooseEmploymentType('zlecenie');
    });
    act(() => {
      result.current.startDetailed();
    });
    act(() => {
      result.current.back();
    });

    expect(result.current.step).toBe(2);
    expect(result.current.stage).toBe('zlecenieDefaults');
    expect(result.current.totalSteps).toBe(2);
  });

  it('back from the second step returns to the employment type step', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.chooseEmploymentType('umowa_o_prace');
    });
    act(() => {
      result.current.back();
    });

    expect(result.current.step).toBe(1);
    expect(result.current.stage).toBe('employmentType');
  });

  it('back() never goes below step 1', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.back();
    });

    expect(result.current.step).toBe(1);
  });

  it('umowa finish without a salary does not submit and keeps more settings closed', async () => {
    const updateContractSettings = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue(
      mockOf({
        mutateAsync: updateContractSettings,
      })
    );
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.chooseEmploymentType('umowa_o_prace');
    });
    act(() => {
      result.current.finish();
    });

    await waitFor(() =>
      expect(result.current.contractForm.getFieldState('monthlySalary').error).toBeDefined()
    );
    expect(updateContractSettings).not.toHaveBeenCalled();
    expect(result.current.moreSettingsOpen).toBe(false);
  });

  it('umowa finish with a salary saves it together with the default minimum wage', async () => {
    const updateSettings = vi.fn().mockResolvedValue(undefined);
    const updateContractSettings = vi.fn().mockResolvedValue(undefined);
    const completeOnboarding = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue(mockOf({ mutateAsync: updateSettings }));
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue(
      mockOf({
        mutateAsync: updateContractSettings,
      })
    );
    vi.mocked(useCompleteOnboardingMutation).mockReturnValue(
      mockOf({
        mutateAsync: completeOnboarding,
      })
    );
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.chooseEmploymentType('umowa_o_prace');
    });
    act(() => {
      result.current.contractForm.setValue('monthlySalary', '5200');
    });
    act(() => {
      result.current.finish();
    });

    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard'));
    expect(updateSettings).toHaveBeenCalledWith({ employmentType: 'umowa_o_prace' });
    expect(updateContractSettings).toHaveBeenCalledWith(
      expect.objectContaining({ monthlySalary: 5200, minimumWage: 4806 })
    );
    expect(completeOnboarding).toHaveBeenCalled();
  });

  it('umowa finish opens more settings when a hidden field is invalid', async () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.chooseEmploymentType('umowa_o_prace');
    });
    act(() => {
      result.current.contractForm.setValue('monthlySalary', '5200');
      result.current.contractForm.setValue('minimumWage', '');
    });
    act(() => {
      result.current.finish();
    });

    await waitFor(() => expect(result.current.moreSettingsOpen).toBe(true));
  });

  it('addRow stops appending once MAX_THRESHOLDS is reached', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    expect(result.current.thresholdRows.fields).toHaveLength(3);

    for (let i = 0; i < 15; i++) {
      act(() => {
        result.current.thresholdRows.addRow();
      });
    }

    expect(result.current.thresholdRows.fields).toHaveLength(12);
  });

  it('onValid saves settings, completes onboarding, and redirects to /dashboard', async () => {
    const updateSettings = vi.fn().mockResolvedValue(undefined);
    const completeOnboarding = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue(mockOf({ mutateAsync: updateSettings }));
    vi.mocked(useCompleteOnboardingMutation).mockReturnValue(
      mockOf({
        mutateAsync: completeOnboarding,
      })
    );

    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    await act(async () => {
      await result.current.onValid({
        productivityMeasure: 'points',
        paymentType: 'per_hour',
        nightBonusEnabled: false,
        nightBonusRate: undefined,
        housingBonusEnabled: false,
        housingBonusAmount: undefined,
        agencyPaysVacation: false,
        vacationHourlyRate: undefined,
        agencyPaysSickLeave: false,
        sickLeavePercent: undefined,
        thresholds: [{ minValue: 0, maxValue: 145.99, rate: 28 }],
      });
    });

    expect(updateSettings).toHaveBeenCalled();
    expect(completeOnboarding).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/dashboard');
  });

  it('onValidContract saves contract settings, completes onboarding, and redirects to /dashboard', async () => {
    const updateSettings = vi.fn().mockResolvedValue(undefined);
    const updateContractSettings = vi.fn().mockResolvedValue(undefined);
    const completeOnboarding = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue(mockOf({ mutateAsync: updateSettings }));
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue(
      mockOf({
        mutateAsync: updateContractSettings,
      })
    );
    vi.mocked(useCompleteOnboardingMutation).mockReturnValue(
      mockOf({
        mutateAsync: completeOnboarding,
      })
    );

    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    await act(async () => {
      await result.current.onValidContract({
        monthlySalary: 5000,
        minimumWage: 4600,
        isUnder26: false,
        ppkEnabled: false,
        elevatedTaxCosts: false,
        akordThresholds: [{ minValue: 0, maxValue: 99.99, rate: 0 }],
      });
    });

    expect(updateSettings).toHaveBeenCalledWith({ employmentType: 'umowa_o_prace' });
    expect(updateContractSettings).toHaveBeenCalled();
    expect(completeOnboarding).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/dashboard');
  });
});
