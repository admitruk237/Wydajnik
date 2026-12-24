import { useMemo } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
import {
  useSettingsQuery,
  useUpdateSettingsMutation,
  type EmploymentType,
} from '@/entities/settings';
import {
  toAgencyLeaveDto,
  toContractFormValues,
  toContractSettingsDto,
  toPayTermsDto,
  toSettingsFormValues,
  useContractForm,
  useSettingsForm,
  type ContractFormInput,
  type ContractFormOutput,
  type SettingsFormInput,
  type SettingsFormOutput,
  type ThresholdRows,
} from '@/features/pay-settings';

interface UseProfileFormResult {
  isLoading: boolean;
  isContractEmployee: boolean;
  employmentType: EmploymentType | undefined;
  handleEmploymentTypeChange: (type: EmploymentType) => void;
  form: UseFormReturn<SettingsFormInput, unknown, SettingsFormOutput>;
  thresholdRows: ThresholdRows;
  contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
  akordRows: ThresholdRows;
  onValid: (data: SettingsFormOutput) => Promise<void>;
  onValidContract: (data: ContractFormOutput) => Promise<void>;
}

export function useProfileForm(): UseProfileFormResult {
  const t = useTranslations('profile');
  const updateSettingsMutation = useUpdateSettingsMutation();
  const updateContractSettingsMutation = useUpdateContractSettingsMutation();

  const { data: settings, isPending } = useSettingsQuery();
  const employmentType = settings?.employmentType;
  const isContractEmployee = employmentType === 'umowa_o_prace';
  const { data: contractSettings } = useContractSettingsQuery({ enabled: isContractEmployee });

  const settingsValues = useMemo(
    () => (settings ? toSettingsFormValues(settings) : undefined),
    [settings]
  );
  const contractValues = useMemo(
    () => (contractSettings ? toContractFormValues(contractSettings) : undefined),
    [contractSettings]
  );

  const { form, thresholdRows } = useSettingsForm({ values: settingsValues });
  const { form: contractForm, thresholdRows: akordRows } = useContractForm({
    values: contractValues,
  });

  async function saveWithToast(save: () => Promise<unknown>) {
    try {
      await save();
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    }
  }

  function onValid(data: SettingsFormOutput) {
    return saveWithToast(() =>
      updateSettingsMutation.mutateAsync({ ...toPayTermsDto(data), ...toAgencyLeaveDto(data) })
    );
  }

  function onValidContract(data: ContractFormOutput) {
    return saveWithToast(() =>
      updateContractSettingsMutation.mutateAsync(toContractSettingsDto(data))
    );
  }

  return {
    isLoading: isPending,
    isContractEmployee,
    employmentType,
    handleEmploymentTypeChange: (type) => updateSettingsMutation.mutate({ employmentType: type }),
    form,
    thresholdRows,
    contractForm,
    akordRows,
    onValid,
    onValidContract,
  };
}
