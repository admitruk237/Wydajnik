import { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import type {
  EmploymentType,
  PaymentType,
  ProductivityMeasure,
  UpdateSettingsDto,
} from '@/entities/settings';
import { useUpdateSettingsMutation, useCompleteOnboardingMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
import { useRouter } from '@/i18n/navigation';
import { meQueryKey, type CurrentUser } from '@/entities/user';
import {
  MAX_THRESHOLDS,
  createSettingsSchema,
  createContractSchema,
  computeNextThresholdRow,
  type SettingsFormInput,
  type SettingsFormOutput,
  type ContractFormInput,
  type ContractFormOutput,
} from './schema';
import { DEFAULT_THRESHOLDS, DEFAULT_AKORD_THRESHOLDS } from './constants';

interface UseOnboardingWizardResult {
  step: number;
  totalSteps: number;
  submitting: boolean;
  employmentType: EmploymentType;
  setEmploymentType: (type: EmploymentType) => void;
  hasPriorWork: boolean | null;
  setHasPriorWork: (value: boolean) => void;
  next: () => Promise<void>;
  back: () => void;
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
  onValid: (data: SettingsFormOutput) => Promise<void>;
  onValidContract: (data: ContractFormOutput) => Promise<void>;
}

export function useOnboardingWizard(): UseOnboardingWizardResult {
  const tv = useTranslations('validation');
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateSettingsMutation = useUpdateSettingsMutation();
  const completeOnboardingMutation = useCompleteOnboardingMutation();
  const updateContractSettingsMutation = useUpdateContractSettingsMutation();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [employmentType, setEmploymentType] = useState<EmploymentType>('zlecenie');
  const [hasPriorWork, setHasPriorWork] = useState<boolean | null>(null);

  const totalSteps = (employmentType === 'zlecenie' ? 6 : 4) + 1;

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
      thresholds: DEFAULT_THRESHOLDS as unknown as SettingsFormInput['thresholds'],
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

  const productivityMeasure = form.watch('productivityMeasure');
  const paymentType = form.watch('paymentType');
  const nightBonusEnabled = form.watch('nightBonusEnabled');
  const housingBonusEnabled = form.watch('housingBonusEnabled');

  const contractForm = useForm<ContractFormInput, unknown, ContractFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(contractSchema),
    defaultValues: {
      monthlySalary: '' as unknown as undefined,
      minimumWage: '' as unknown as undefined,
      isUnder26: false,
      ppkEnabled: false,
      akordThresholds: DEFAULT_AKORD_THRESHOLDS as unknown as ContractFormInput['akordThresholds'],
    },
  });
  const {
    fields: akordFields,
    append: appendAkord,
    remove: removeAkordField,
  } = useFieldArray({ control: contractForm.control, name: 'akordThresholds' });

  const contractSettingsQuery = useContractSettingsQuery({
    enabled: employmentType === 'umowa_o_prace',
  });

  useEffect(() => {
    if (!contractSettingsQuery.data) return;
    const settings = contractSettingsQuery.data;
    contractForm.reset({
      monthlySalary: String(settings.monthlySalary) as unknown as undefined,
      minimumWage: String(settings.minimumWage) as unknown as undefined,
      isUnder26: settings.isUnder26,
      ppkEnabled: settings.ppkEnabled,
      akordThresholds: settings.akordThresholds.map((th) => ({
        minValue: String(th.minValue) as unknown as undefined,
        maxValue: String(th.maxValue) as unknown as undefined,
        rate: String(th.rate) as unknown as undefined,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractSettingsQuery.data]);

  function addAkordThreshold() {
    const current = contractForm.getValues('akordThresholds');
    if (current.length >= MAX_THRESHOLDS) return;
    appendAkord(computeNextThresholdRow(current, () => 0));
  }

  function removeAkordThreshold(index: number) {
    removeAkordField(index);
  }

  async function next() {
    if (employmentType === 'umowa_o_prace' && step === 2) {
      const valid = await contractForm.trigger(['monthlySalary', 'minimumWage']);
      if (!valid) return;
    }
    setStep((s) => Math.min(totalSteps, s + 1));
  }

  function back() {
    setStep((s) => Math.max(1, s - 1));
  }

  function addThreshold() {
    const current = form.getValues('thresholds');
    if (current.length >= MAX_THRESHOLDS) return;
    append(computeNextThresholdRow(current, (lastRate) => (lastRate ?? 25) + 1));
  }

  function removeThreshold(index: number) {
    remove(index);
  }

  async function onValid(data: SettingsFormOutput) {
    setSubmitting(true);
    try {
      const dto: UpdateSettingsDto = {
        employmentType: 'zlecenie',
        productivityMeasure: data.productivityMeasure as ProductivityMeasure,
        paymentType: data.paymentType as PaymentType,
        nightBonusEnabled: data.nightBonusEnabled,
        nightBonusRate: data.nightBonusEnabled ? (data.nightBonusRate ?? 0) : 0,
        housingBonusEnabled: data.housingBonusEnabled,
        housingBonusAmount: data.housingBonusEnabled ? (data.housingBonusAmount ?? 0) : 0,
        thresholds: data.thresholds.map((th, i) => ({
          level: i + 1,
          minValue: th.minValue,
          maxValue: th.maxValue,
          rate: th.rate,
        })),
      };
      await updateSettingsMutation.mutateAsync(dto);
      await completeOnboardingMutation.mutateAsync();
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, (old) =>
        old ? { ...old, onboardingCompleted: true } : old,
      );
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }

  async function onValidContract(data: ContractFormOutput) {
    setSubmitting(true);
    try {
      await updateSettingsMutation.mutateAsync({ employmentType: 'umowa_o_prace' });
      await updateContractSettingsMutation.mutateAsync({
        monthlySalary: data.monthlySalary,
        minimumWage: data.minimumWage,
        isUnder26: data.isUnder26,
        ppkEnabled: data.ppkEnabled,
        akordThresholds: data.akordThresholds.map((th, i) => ({
          level: i + 1,
          minValue: th.minValue,
          maxValue: th.maxValue,
          rate: th.rate,
        })),
      });
      await completeOnboardingMutation.mutateAsync();
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, (old) =>
        old ? { ...old, onboardingCompleted: true } : old,
      );
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }

  return {
    step,
    totalSteps,
    submitting,
    employmentType,
    setEmploymentType,
    hasPriorWork,
    setHasPriorWork,
    next,
    back,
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
    onValid,
    onValidContract,
  };
}
