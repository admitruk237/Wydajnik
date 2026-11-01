import { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray, useWatch, type FieldErrors, type UseFormReturn } from 'react-hook-form';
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
import { meQueryKey, rememberSession, type CurrentUser } from '@/entities/user';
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
import { DEFAULT_THRESHOLDS, DEFAULT_AKORD_THRESHOLDS, DEFAULT_MINIMUM_WAGE } from './constants';
import {
  FIRST_DETAILED_STEP,
  resolveStage,
  resolveTotalSteps,
  type OnboardingPath,
  type OnboardingStage,
} from './stage';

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
  thresholds: SettingsFormInput['thresholds'];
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
  const [path, setPath] = useState<OnboardingPath>('quick');
  const [submitting, setSubmitting] = useState(false);
  const [employmentType, setEmploymentType] = useState<EmploymentType>('zlecenie');
  const [moreSettingsOpen, setMoreSettingsOpen] = useState(false);

  const totalSteps = resolveTotalSteps(employmentType, path);
  const stage = resolveStage(employmentType, path, step);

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

  const productivityMeasure = useWatch({ control: form.control, name: 'productivityMeasure' });
  const paymentType = useWatch({ control: form.control, name: 'paymentType' });
  const nightBonusEnabled = useWatch({ control: form.control, name: 'nightBonusEnabled' });
  const housingBonusEnabled = useWatch({ control: form.control, name: 'housingBonusEnabled' });
  const thresholds = useWatch({ control: form.control, name: 'thresholds' });

  const contractForm = useForm<ContractFormInput, unknown, ContractFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(contractSchema),
    defaultValues: {
      monthlySalary: '' as unknown as undefined,
      minimumWage: String(DEFAULT_MINIMUM_WAGE) as unknown as undefined,
      isUnder26: false,
      ppkEnabled: false,
      elevatedTaxCosts: false,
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
      monthlySalary: (settings.monthlySalary > 0
        ? String(settings.monthlySalary)
        : contractForm.getValues('monthlySalary')) as unknown as undefined,
      minimumWage: String(settings.minimumWage) as unknown as undefined,
      isUnder26: settings.isUnder26,
      ppkEnabled: settings.ppkEnabled,
      elevatedTaxCosts: settings.elevatedTaxCosts,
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

  function chooseEmploymentType(type: EmploymentType) {
    setEmploymentType(type);
    setPath('quick');
    setStep(2);
  }

  function startDetailed() {
    setPath('detailed');
    setStep(FIRST_DETAILED_STEP);
  }

  function next() {
    setStep((s) => Math.min(totalSteps, s + 1));
  }

  function back() {
    if (step <= 1) return;
    if (path === 'detailed' && step === FIRST_DETAILED_STEP) {
      setPath('quick');
      return;
    }
    setStep((s) => s - 1);
  }

  function handleInvalidContract(errors: FieldErrors<ContractFormInput>) {
    const hasHiddenError = Object.keys(errors).some((field) => field !== 'monthlySalary');
    if (hasHiddenError) setMoreSettingsOpen(true);
  }

  function finish() {
    if (employmentType === 'zlecenie') {
      form.handleSubmit(onValid)();
      return;
    }
    contractForm.handleSubmit(onValidContract, handleInvalidContract)();
  }

  function addThreshold() {
    const current = form.getValues('thresholds');
    if (current.length >= MAX_THRESHOLDS) return;
    append(computeNextThresholdRow(current, (lastRate) => (lastRate ?? 25) + 1));
  }

  function removeThreshold(index: number) {
    remove(index);
  }

  function openDashboardAfterOnboarding() {
    const onboardedUser = queryClient.setQueryData<CurrentUser | null>(meQueryKey, (old) =>
      old ? { ...old, onboardingCompleted: true } : old,
    );
    if (onboardedUser) rememberSession(onboardedUser);
    router.replace('/dashboard');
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
      openDashboardAfterOnboarding();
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
        elevatedTaxCosts: data.elevatedTaxCosts,
        akordThresholds: data.akordThresholds.map((th, i) => ({
          level: i + 1,
          minValue: th.minValue,
          maxValue: th.maxValue,
          rate: th.rate,
        })),
      });
      await completeOnboardingMutation.mutateAsync();
      openDashboardAfterOnboarding();
    } finally {
      setSubmitting(false);
    }
  }

  return {
    step,
    totalSteps,
    stage,
    submitting,
    employmentType,
    chooseEmploymentType,
    startDetailed,
    moreSettingsOpen,
    setMoreSettingsOpen,
    next,
    back,
    finish,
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
    thresholds,
    onValid,
    onValidContract,
  };
}
