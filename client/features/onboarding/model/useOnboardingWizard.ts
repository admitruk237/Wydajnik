import { useMemo, useState } from 'react';
import type { FieldErrors, UseFormReturn } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
  type ContractSettings,
} from '@/entities/contract-settings';
import {
  useCompleteOnboardingMutation,
  useUpdateSettingsMutation,
  type EmploymentType,
} from '@/entities/settings';
import { meQueryKey, rememberSession, type CurrentUser } from '@/entities/user';
import {
  DEFAULT_CONTRACT_FORM,
  DEFAULT_SETTINGS_FORM,
  toContractFormValues,
  toContractSettingsDto,
  toPayTermsDto,
  useContractForm,
  useSettingsForm,
  type ContractFormInput,
  type ContractFormOutput,
  type SettingsFormInput,
  type SettingsFormOutput,
  type ThresholdRows,
} from '@/features/pay-settings';
import { useRouter } from '@/shared/i18n/navigation';
import type { OnboardingStage } from './stage';
import { useWizardSteps } from './useWizardSteps';

interface UseOnboardingWizardResult {
  step: number;
  totalSteps: number;
  stage: OnboardingStage;
  submitting: boolean;
  employmentType: EmploymentType;
  chooseEmploymentType: (type: EmploymentType) => void;
  startDetailed: () => void;
  moreSettingsOpen: boolean;
  setMoreSettingsOpen: (open: boolean) => void;
  next: () => void;
  back: () => void;
  finish: () => void;
  form: UseFormReturn<SettingsFormInput, unknown, SettingsFormOutput>;
  thresholdRows: ThresholdRows;
  contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
  akordRows: ThresholdRows;
  onValid: (data: SettingsFormOutput) => Promise<void>;
  onValidContract: (data: ContractFormOutput) => Promise<void>;
}

function toInitialContractForm(settings: ContractSettings): ContractFormInput {
  const values = toContractFormValues(settings);
  return settings.monthlySalary > 0 ? values : { ...values, monthlySalary: '' };
}

export function useOnboardingWizard(): UseOnboardingWizardResult {
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateSettingsMutation = useUpdateSettingsMutation();
  const completeOnboardingMutation = useCompleteOnboardingMutation();
  const updateContractSettingsMutation = useUpdateContractSettingsMutation();
  const steps = useWizardSteps();
  const [submitting, setSubmitting] = useState(false);
  const [moreSettingsOpen, setMoreSettingsOpen] = useState(false);

  const { data: contractSettings } = useContractSettingsQuery({
    enabled: steps.employmentType === 'umowa_o_prace',
  });
  const savedContractForm = useMemo(
    () => (contractSettings ? toInitialContractForm(contractSettings) : undefined),
    [contractSettings]
  );

  const { form, thresholdRows } = useSettingsForm({ defaultValues: DEFAULT_SETTINGS_FORM });
  const { form: contractForm, thresholdRows: akordRows } = useContractForm({
    defaultValues: DEFAULT_CONTRACT_FORM,
    values: savedContractForm,
    keepTypedValues: true,
  });

  function openDashboard() {
    const onboardedUser = queryClient.setQueryData<CurrentUser | null>(meQueryKey, (user) =>
      user ? { ...user, onboardingCompleted: true } : user
    );
    if (onboardedUser) rememberSession(onboardedUser);
    router.replace('/dashboard');
  }

  async function completeOnboarding(saveSettings: () => Promise<unknown>) {
    setSubmitting(true);
    try {
      await saveSettings();
      await completeOnboardingMutation.mutateAsync();
      openDashboard();
    } finally {
      setSubmitting(false);
    }
  }

  function onValid(data: SettingsFormOutput) {
    return completeOnboarding(() =>
      updateSettingsMutation.mutateAsync({ employmentType: 'zlecenie', ...toPayTermsDto(data) })
    );
  }

  function onValidContract(data: ContractFormOutput) {
    return completeOnboarding(async () => {
      await updateSettingsMutation.mutateAsync({ employmentType: 'umowa_o_prace' });
      await updateContractSettingsMutation.mutateAsync(toContractSettingsDto(data));
    });
  }

  function handleInvalidContract(errors: FieldErrors<ContractFormInput>) {
    const hasHiddenError = Object.keys(errors).some((field) => field !== 'monthlySalary');
    if (hasHiddenError) setMoreSettingsOpen(true);
  }

  function finish() {
    if (steps.employmentType === 'zlecenie') {
      void form.handleSubmit(onValid)();
      return;
    }
    void contractForm.handleSubmit(onValidContract, handleInvalidContract)();
  }

  return {
    ...steps,
    submitting,
    moreSettingsOpen,
    setMoreSettingsOpen,
    finish,
    form,
    thresholdRows,
    contractForm,
    akordRows,
    onValid,
    onValidContract,
  };
}
