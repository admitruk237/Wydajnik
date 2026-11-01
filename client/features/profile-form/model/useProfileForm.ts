import { useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm, useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  MAX_THRESHOLDS,
  createSettingsSchema,
  createContractSchema,
  computeNextThresholdRow,
  type SettingsFormInput,
  type SettingsFormOutput,
  type ContractFormInput,
  type ContractFormOutput,
} from '@/features/onboarding';
import { useSettingsQuery, useUpdateSettingsMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
  DEFAULT_SETTLEMENT_PERIOD_MONTHS,
} from '@/entities/contract-settings';
import type {
  EmploymentType,
  PaymentType,
  ProductivityMeasure,
  UpdateSettingsDto,
} from '@/entities/settings';
import type { UpdateContractSettingsDto } from '@/entities/contract-settings';

interface UseProfileFormResult {
  isLoading: boolean;
  employmentType: EmploymentType | undefined;
  handleEmploymentTypeChange: (type: EmploymentType) => void;
  form: UseFormReturn<SettingsFormInput, unknown, SettingsFormOutput>;
  contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
  thresholdFields: { id: string }[];
  addThreshold: () => void;
  removeThreshold: (index: number) => void;
  akordFields: { id: string }[];
  addAkordThreshold: () => void;
  removeAkordThreshold: (index: number) => void;
  productivityMeasure: ProductivityMeasure;
  paymentType: PaymentType;
  nightBonusEnabled: boolean;
  housingBonusEnabled: boolean;
  agencyPaysVacation: boolean;
  agencyPaysSickLeave: boolean;
  onValid: (data: SettingsFormOutput) => Promise<void>;
  onValidContract: (data: ContractFormOutput) => Promise<void>;
}

export function useProfileForm(): UseProfileFormResult {
  const t = useTranslations('profile');
  const tv = useTranslations('validation');

  const schema = useMemo(() => createSettingsSchema(tv), [tv]);
  const contractSchema = useMemo(() => createContractSchema(tv), [tv]);

  const form = useForm<SettingsFormInput, unknown, SettingsFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: {
      productivityMeasure: 'points',
      paymentType: 'per_hour',
      nightBonusEnabled: false,
      nightBonusRate: '' as unknown as undefined,
      housingBonusEnabled: false,
      housingBonusAmount: '' as unknown as undefined,
      agencyPaysVacation: false,
      vacationHourlyRate: '' as unknown as undefined,
      agencyPaysSickLeave: false,
      sickLeavePercent: '' as unknown as undefined,
      thresholds: [],
    },
  });

  const {
    fields: thresholdFields,
    append,
    remove,
  } = useFieldArray({
    control: form.control,
    name: 'thresholds',
  });

  const contractForm = useForm<ContractFormInput, unknown, ContractFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(contractSchema),
    defaultValues: {
      monthlySalary: '' as unknown as undefined,
      minimumWage: '' as unknown as undefined,
      isUnder26: false,
      ppkEnabled: false,
      elevatedTaxCosts: false,
      settlementPeriodMonths: DEFAULT_SETTLEMENT_PERIOD_MONTHS,
      akordThresholds: [],
    },
  });

  const {
    fields: akordFields,
    append: appendAkord,
    remove: removeAkordField,
  } = useFieldArray({ control: contractForm.control, name: 'akordThresholds' });

  const updateSettingsMutation = useUpdateSettingsMutation();
  const updateContractSettingsMutation = useUpdateContractSettingsMutation();

  const productivityMeasure = useWatch({ control: form.control, name: 'productivityMeasure' });
  const paymentType = useWatch({ control: form.control, name: 'paymentType' });
  const nightBonusEnabled = useWatch({ control: form.control, name: 'nightBonusEnabled' });
  const housingBonusEnabled = useWatch({ control: form.control, name: 'housingBonusEnabled' });
  const agencyPaysVacation =
    useWatch({ control: form.control, name: 'agencyPaysVacation' }) ?? false;
  const agencyPaysSickLeave =
    useWatch({ control: form.control, name: 'agencyPaysSickLeave' }) ?? false;

  const settingsQuery = useSettingsQuery();
  const employmentType: EmploymentType | undefined = settingsQuery.data?.employmentType;

  const contractSettingsQuery = useContractSettingsQuery({
    enabled: employmentType === 'umowa_o_prace',
  });

  useEffect(() => {
    if (!settingsQuery.data) return;
    const settings = settingsQuery.data;
    form.reset({
      productivityMeasure: settings.productivityMeasure,
      paymentType: settings.paymentType,
      nightBonusEnabled: settings.nightBonusEnabled,
      nightBonusRate: String(settings.nightBonusRate) as unknown as undefined,
      housingBonusEnabled: settings.housingBonusEnabled,
      housingBonusAmount: String(settings.housingBonusAmount) as unknown as undefined,
      agencyPaysVacation: settings.agencyPaysVacation,
      vacationHourlyRate: String(settings.vacationHourlyRate) as unknown as undefined,
      agencyPaysSickLeave: settings.agencyPaysSickLeave,
      sickLeavePercent: String(settings.sickLeavePercent) as unknown as undefined,
      thresholds: settings.thresholds.map((th) => ({
        minValue: String(th.minValue) as unknown as undefined,
        maxValue: String(th.maxValue) as unknown as undefined,
        rate: String(th.rate) as unknown as undefined,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsQuery.data]);

  useEffect(() => {
    if (!contractSettingsQuery.data) return;
    const settings = contractSettingsQuery.data;
    contractForm.reset({
      monthlySalary: String(settings.monthlySalary) as unknown as undefined,
      minimumWage: String(settings.minimumWage) as unknown as undefined,
      isUnder26: settings.isUnder26,
      ppkEnabled: settings.ppkEnabled,
      elevatedTaxCosts: settings.elevatedTaxCosts,
      settlementPeriodMonths: settings.settlementPeriodMonths,
      akordThresholds: settings.akordThresholds.map((th) => ({
        minValue: String(th.minValue) as unknown as undefined,
        maxValue: String(th.maxValue) as unknown as undefined,
        rate: String(th.rate) as unknown as undefined,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractSettingsQuery.data]);

  function handleEmploymentTypeChange(type: EmploymentType) {
    updateSettingsMutation.mutate({ employmentType: type });
  }

  function addThreshold() {
    const current = form.getValues('thresholds');
    if (current.length >= MAX_THRESHOLDS) return;
    append(computeNextThresholdRow(current, (lastRate) => (lastRate ?? 25) + 1));
  }

  function removeThreshold(index: number) {
    remove(index);
  }

  function addAkordThreshold() {
    const current = contractForm.getValues('akordThresholds');
    if (current.length >= MAX_THRESHOLDS) return;
    appendAkord(computeNextThresholdRow(current, () => 0));
  }

  function removeAkordThreshold(index: number) {
    removeAkordField(index);
  }

  async function onValid(data: SettingsFormOutput) {
    const dto: UpdateSettingsDto = {
      productivityMeasure: data.productivityMeasure as ProductivityMeasure,
      paymentType: data.paymentType as PaymentType,
      nightBonusEnabled: data.nightBonusEnabled,
      nightBonusRate: data.nightBonusEnabled ? (data.nightBonusRate ?? 0) : 0,
      housingBonusEnabled: data.housingBonusEnabled,
      housingBonusAmount: data.housingBonusEnabled ? (data.housingBonusAmount ?? 0) : 0,
      agencyPaysVacation: data.agencyPaysVacation ?? false,
      vacationHourlyRate: data.agencyPaysVacation ? (data.vacationHourlyRate ?? 0) : 0,
      agencyPaysSickLeave: data.agencyPaysSickLeave ?? false,
      ...(data.agencyPaysSickLeave ? { sickLeavePercent: data.sickLeavePercent ?? 0 } : {}),
      thresholds: data.thresholds.map((th, i) => ({
        level: i + 1,
        minValue: th.minValue,
        maxValue: th.maxValue,
        rate: th.rate,
      })),
    };

    try {
      await updateSettingsMutation.mutateAsync(dto);
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    }
  }

  async function onValidContract(data: ContractFormOutput) {
    const dto: UpdateContractSettingsDto = {
      monthlySalary: data.monthlySalary,
      minimumWage: data.minimumWage,
      isUnder26: data.isUnder26,
      ppkEnabled: data.ppkEnabled,
      elevatedTaxCosts: data.elevatedTaxCosts,
      settlementPeriodMonths: data.settlementPeriodMonths,
      akordThresholds: data.akordThresholds.map((th, i) => ({
        level: i + 1,
        minValue: th.minValue,
        maxValue: th.maxValue,
        rate: th.rate,
      })),
    };

    try {
      await updateContractSettingsMutation.mutateAsync(dto);
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    }
  }

  return {
    isLoading: settingsQuery.isPending,
    employmentType,
    handleEmploymentTypeChange,
    form,
    contractForm,
    thresholdFields,
    addThreshold,
    removeThreshold,
    akordFields,
    addAkordThreshold,
    removeAkordThreshold,
    productivityMeasure,
    paymentType,
    nightBonusEnabled,
    housingBonusEnabled,
    agencyPaysVacation,
    agencyPaysSickLeave,
    onValid,
    onValidContract,
  };
}
