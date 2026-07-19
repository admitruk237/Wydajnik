'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/shared/ui/form';
import type {
  EmploymentType,
  PaymentType,
  ProductivityMeasure,
  UpdateSettingsDto,
} from '@/entities/settings';
import {
  useUpdateSettingsMutation,
  useCompleteOnboardingMutation,
} from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
import { useRouter } from '@/i18n/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { meQueryKey, type CurrentUser } from '@/entities/user';
import { SummaryEntryForm } from '@/features/summary-entry';
import { ThresholdsFieldArray } from './ThresholdsFieldArray';
import {
  MAX_THRESHOLDS,
  createSettingsSchema,
  createContractSchema,
  computeNextThresholdRow,
  type SettingsFormInput,
  type SettingsFormOutput,
  type ContractFormInput,
  type ContractFormOutput,
} from '../model/schema';

export function OnboardingWizard() {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const tv = useTranslations('validation');
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateSettingsMutation = useUpdateSettingsMutation();
  const completeOnboardingMutation = useCompleteOnboardingMutation();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [employmentType, setEmploymentType] = useState<EmploymentType>('zlecenie');
  const [hasPriorWork, setHasPriorWork] = useState<boolean | null>(null);

  const TOTAL_STEPS = (employmentType === 'zlecenie' ? 6 : 4) + 1;

  const schema = useMemo(() => createSettingsSchema(tv), [tv]);
  const contractSchema = useMemo(() => createContractSchema(tv), [tv]);

  type FormInput = SettingsFormInput;
  type FormOutput = SettingsFormOutput;
  type ContractFormInputT = ContractFormInput;
  type ContractFormOutputT = ContractFormOutput;

  const form = useForm<FormInput, unknown, FormOutput>({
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
      thresholds: [
        { minValue: '0' as unknown as undefined, maxValue: '145.99' as unknown as undefined, rate: '28' as unknown as undefined },
        { minValue: '146' as unknown as undefined, maxValue: '155.99' as unknown as undefined, rate: '30' as unknown as undefined },
        { minValue: '156' as unknown as undefined, maxValue: '999' as unknown as undefined, rate: '33' as unknown as undefined },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'thresholds',
  });

  const productivityMeasure = form.watch('productivityMeasure');
  const paymentType = form.watch('paymentType');
  const nightBonusEnabled = form.watch('nightBonusEnabled');
  const housingBonusEnabled = form.watch('housingBonusEnabled');

  const contractForm = useForm<ContractFormInputT, unknown, ContractFormOutputT>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(contractSchema),
    defaultValues: {
      monthlySalary: '' as unknown as undefined,
      minimumWage: '' as unknown as undefined,
      isUnder26: false,
      ppkEnabled: false,
      akordThresholds: [
        { minValue: '0' as unknown as undefined, maxValue: '99.99' as unknown as undefined, rate: '0' as unknown as undefined },
        { minValue: '100' as unknown as undefined, maxValue: '149.99' as unknown as undefined, rate: '0.05' as unknown as undefined },
        { minValue: '150' as unknown as undefined, maxValue: '999999' as unknown as undefined, rate: '0.06' as unknown as undefined },
      ],
    },
  });
  const {
    fields: akordFields,
    append: appendAkord,
    remove: removeAkordField,
  } = useFieldArray({ control: contractForm.control, name: 'akordThresholds' });

  const updateContractSettingsMutation = useUpdateContractSettingsMutation();

  // Every new user already has real seeded akord thresholds (from registration) —
  // pull them in instead of leaving the hardcoded 3-row placeholder default above.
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
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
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

  async function onValid(data: FormOutput) {
    setSubmitting(true);
    try {
      const dto: UpdateSettingsDto = {
        employmentType: 'zlecenie',
        productivityMeasure: data.productivityMeasure as ProductivityMeasure,
        paymentType: data.paymentType as PaymentType,
        nightBonusEnabled: data.nightBonusEnabled,
        nightBonusRate: data.nightBonusEnabled ? (data.nightBonusRate ?? 0) : 0,
        housingBonusEnabled: data.housingBonusEnabled,
        housingBonusAmount: data.housingBonusEnabled
          ? (data.housingBonusAmount ?? 0)
          : 0,
        thresholds: data.thresholds.map((th, i) => ({
          level: i + 1,
          minValue: th.minValue,
          maxValue: th.maxValue,
          rate: th.rate,
        })),
      };
      await updateSettingsMutation.mutateAsync(dto);
      await completeOnboardingMutation.mutateAsync();
      // Patch the cache directly instead of invalidating + awaiting a refetch:
      // completeOnboardingMutation already told us the true value, and if that
      // refetch were to fail silently (e.g. a flaky mobile connection), the
      // stale cached `onboardingCompleted: false` would survive the redirect
      // and DashboardPage's guard would bounce straight back to /onboarding,
      // resetting this wizard to step 1.
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, (old) =>
        old ? { ...old, onboardingCompleted: true } : old,
      );
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }

  async function onValidContract(data: ContractFormOutputT) {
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
      // Patch the cache directly instead of invalidating + awaiting a refetch:
      // completeOnboardingMutation already told us the true value, and if that
      // refetch were to fail silently (e.g. a flaky mobile connection), the
      // stale cached `onboardingCompleted: false` would survive the redirect
      // and DashboardPage's guard would bounce straight back to /onboarding,
      // resetting this wizard to step 1.
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, (old) =>
        old ? { ...old, onboardingCompleted: true } : old,
      );
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Form {...form}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="mx-auto flex max-w-2xl flex-col gap-4 py-4 sm:gap-6 sm:py-8"
      >
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('title')}</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {t('stepOf', { current: step, total: TOTAL_STEPS })}
          </p>
        </div>

        <Card>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              {step === 1 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('employmentTypeTitle')}</CardTitle>
                    <CardDescription>{t('employmentTypeDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex gap-3">
                    <Button
                      type="button"
                      variant={employmentType === 'zlecenie' ? 'default' : 'outline'}
                      onClick={() => setEmploymentType('zlecenie')}
                    >
                      {t('employmentTypeZlecenie')}
                    </Button>
                    <Button
                      type="button"
                      variant={employmentType === 'umowa_o_prace' ? 'default' : 'outline'}
                      onClick={() => setEmploymentType('umowa_o_prace')}
                    >
                      {t('employmentTypeUmowaOPrace')}
                    </Button>
                  </CardContent>
                </>
              )}

              <Form {...contractForm}>
                {employmentType === 'umowa_o_prace' && step === 2 && (
                  <>
                    <CardHeader>
                      <CardTitle>{t('monthlySalaryTitle')}</CardTitle>
                      <CardDescription>{t('monthlySalaryDescription')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4">
                      <FormField
                        control={contractForm.control}
                        name="monthlySalary"
                        render={({ field }) => (
                          <FormItem>
                            <Label htmlFor="monthly-salary">{t('monthlySalaryLabel')}</Label>
                            <FormControl>
                              <Input
                                id="monthly-salary"
                                type="number"
                                step="0.01"
                                min="0"
                                {...field}
                                value={(field.value as string | undefined) ?? ''}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={contractForm.control}
                        name="minimumWage"
                        render={({ field }) => (
                          <FormItem>
                            <Label htmlFor="minimum-wage">{t('minimumWageLabel')}</Label>
                            <p className="text-xs text-muted-foreground">
                              {t('minimumWageHint')}
                            </p>
                            <FormControl>
                              <Input
                                id="minimum-wage"
                                type="number"
                                step="0.01"
                                min="0"
                                {...field}
                                value={(field.value as string | undefined) ?? ''}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </CardContent>
                  </>
                )}

                {employmentType === 'umowa_o_prace' && step === 3 && (
                  <>
                    <CardHeader>
                      <CardTitle>{t('personalInfoTitle')}</CardTitle>
                      <CardDescription>{t('personalInfoDescription')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 sm:space-y-6">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="is-under-26">{t('isUnder26Label')}</Label>
                        <Switch
                          id="is-under-26"
                          checked={contractForm.watch('isUnder26')}
                          onCheckedChange={(v) =>
                            contractForm.setValue('isUnder26', v, { shouldValidate: false })
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="ppk-enabled">{t('ppkEnabledLabel')}</Label>
                        <Switch
                          id="ppk-enabled"
                          checked={contractForm.watch('ppkEnabled')}
                          onCheckedChange={(v) =>
                            contractForm.setValue('ppkEnabled', v, { shouldValidate: false })
                          }
                        />
                      </div>
                    </CardContent>
                  </>
                )}

                {employmentType === 'umowa_o_prace' && step === 4 && (
                  <>
                    <CardHeader>
                      <CardTitle>{t('akordThresholdsTitle')}</CardTitle>
                      <CardDescription>{t('akordThresholdsDescription')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ThresholdsFieldArray
                        control={contractForm.control}
                        name="akordThresholds"
                        fields={akordFields}
                        rateStep="0.0001"
                        onRemove={removeAkordThreshold}
                        onAdd={addAkordThreshold}
                        canAddMore={akordFields.length < MAX_THRESHOLDS}
                        levelLabel={t('thresholdLevel')}
                        minLabel={t('thresholdMin')}
                        maxLabel={t('thresholdMax')}
                        rateLabel={t('thresholdRate')}
                        addLabel={t('addThreshold')}
                        maxReachedLabel={t('maxThresholdsReached')}
                        deleteLabel={tCommon('delete')}
                      />
                    </CardContent>
                  </>
                )}
              </Form>

              {employmentType === 'zlecenie' && step === 2 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('measureTitle')}</CardTitle>
                    <CardDescription>{t('measureDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex gap-3">
                    <Button
                      variant={productivityMeasure === 'points' ? 'default' : 'outline'}
                      onClick={() =>
                        form.setValue('productivityMeasure', 'points', {
                          shouldValidate: false,
                        })
                      }
                    >
                      {t('measurePoints')}
                    </Button>
                    <Button
                      variant={
                        productivityMeasure === 'packages' ? 'default' : 'outline'
                      }
                      onClick={() =>
                        form.setValue('productivityMeasure', 'packages', {
                          shouldValidate: false,
                        })
                      }
                    >
                      {t('measurePackages')}
                    </Button>
                  </CardContent>
                </>
              )}

              {employmentType === 'zlecenie' && step === 3 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('paymentTitle')}</CardTitle>
                    <CardDescription>{t('paymentDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex gap-3">
                    <Button
                      variant={paymentType === 'per_hour' ? 'default' : 'outline'}
                      onClick={() =>
                        form.setValue('paymentType', 'per_hour', {
                          shouldValidate: false,
                        })
                      }
                    >
                      {t('paymentPerHour')}
                    </Button>
                    <Button
                      variant={paymentType === 'per_package' ? 'default' : 'outline'}
                      onClick={() =>
                        form.setValue('paymentType', 'per_package', {
                          shouldValidate: false,
                        })
                      }
                    >
                      {t('paymentPerPackage')}
                    </Button>
                  </CardContent>
                </>
              )}

              {employmentType === 'zlecenie' && step === 4 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('nightBonusTitle')}</CardTitle>
                    <CardDescription>{t('nightBonusDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="night-bonus-enabled">
                        {t('nightBonusEnabled')}
                      </Label>
                      <Switch
                        id="night-bonus-enabled"
                        checked={nightBonusEnabled}
                        onCheckedChange={(v) =>
                          form.setValue('nightBonusEnabled', v, {
                            shouldValidate: false,
                          })
                        }
                      />
                    </div>
                    {nightBonusEnabled && (
                      <FormField
                        control={form.control}
                        name="nightBonusRate"
                        render={({ field }) => (
                          <FormItem>
                            <Label htmlFor="night-bonus-rate">
                              {t('nightBonusRate')}
                            </Label>
                            <FormControl>
                              <Input
                                id="night-bonus-rate"
                                type="number"
                                step="0.01"
                                min="0"
                                {...field}
                                value={(field.value as string | undefined) ?? ''}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </CardContent>
                </>
              )}

              {employmentType === 'zlecenie' && step === 5 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('housingBonusTitle')}</CardTitle>
                    <CardDescription>
                      {t('housingBonusDescription')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="housing-bonus-enabled">
                        {t('housingBonusEnabled')}
                      </Label>
                      <Switch
                        id="housing-bonus-enabled"
                        checked={housingBonusEnabled}
                        onCheckedChange={(v) =>
                          form.setValue('housingBonusEnabled', v, {
                            shouldValidate: false,
                          })
                        }
                      />
                    </div>
                    {housingBonusEnabled && (
                      <FormField
                        control={form.control}
                        name="housingBonusAmount"
                        render={({ field }) => (
                          <FormItem>
                            <Label htmlFor="housing-bonus-amount">
                              {t('housingBonusAmount')}
                            </Label>
                            <FormControl>
                              <Input
                                id="housing-bonus-amount"
                                type="number"
                                step="0.01"
                                min="0"
                                {...field}
                                value={(field.value as string | undefined) ?? ''}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </CardContent>
                </>
              )}

              {employmentType === 'zlecenie' && step === 6 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('thresholdsTitle')}</CardTitle>
                    <CardDescription>{t('thresholdsDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ThresholdsFieldArray
                      control={form.control}
                      name="thresholds"
                      fields={fields}
                      onRemove={removeThreshold}
                      onAdd={addThreshold}
                      canAddMore={fields.length < MAX_THRESHOLDS}
                      levelLabel={t('thresholdLevel')}
                      minLabel={t('thresholdMin')}
                      maxLabel={t('thresholdMax')}
                      rateLabel={t('thresholdRate')}
                      addLabel={t('addThreshold')}
                      maxReachedLabel={t('maxThresholdsReached')}
                      deleteLabel={tCommon('delete')}
                    />
                  </CardContent>
                </>
              )}

              {step === TOTAL_STEPS && (
                <>
                  <CardHeader>
                    <CardTitle>{t('priorWorkTitle')}</CardTitle>
                    <CardDescription>{t('priorWorkDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex gap-3">
                      <Button
                        type="button"
                        variant={hasPriorWork === false ? 'default' : 'outline'}
                        onClick={() => setHasPriorWork(false)}
                      >
                        {t('priorWorkNo')}
                      </Button>
                      <Button
                        type="button"
                        variant={hasPriorWork === true ? 'default' : 'outline'}
                        onClick={() => setHasPriorWork(true)}
                      >
                        {t('priorWorkYes')}
                      </Button>
                    </div>
                    {hasPriorWork && (
                      <SummaryEntryForm
                        productivityMeasure={
                          employmentType === 'zlecenie' ? productivityMeasure : 'points'
                        }
                        onSaved={() =>
                          employmentType === 'zlecenie'
                            ? form.handleSubmit(onValid)()
                            : contractForm.handleSubmit(onValidContract)()
                        }
                      />
                    )}
                  </CardContent>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          <CardContent className="flex justify-between border-t pt-3 sm:pt-4">
            <Button variant="outline" onClick={back} disabled={step === 1}>
              {tCommon('back')}
            </Button>
            {step < TOTAL_STEPS ? (
              <Button onClick={next}>{tCommon('continue')}</Button>
            ) : hasPriorWork ? null : (
              <Button
                onClick={() =>
                  employmentType === 'zlecenie'
                    ? form.handleSubmit(onValid)()
                    : contractForm.handleSubmit(onValidContract)()
                }
                disabled={submitting}
              >
                {t('finishButton')}
              </Button>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </Form>
  );
}
