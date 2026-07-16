'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
import { LanguageSwitcher } from '@/features/language-switch';
import { DeleteAccountDialog } from '@/features/delete-account';
import { ThresholdsFieldArray } from '@/features/onboarding';
import { CustomBonusesSection } from './CustomBonusesSection';
import { useSettingsQuery, useUpdateSettingsMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
import { requiredNumber, optionalNumber } from '@/shared/lib/validation';
import type { CurrentUser } from '@/entities/user';
import type {
  EmploymentType,
  PaymentType,
  ProductivityMeasure,
  UpdateSettingsDto,
} from '@/entities/settings';
import type { UpdateContractSettingsDto } from '@/entities/contract-settings';

interface Props {
  user: CurrentUser;
}

export function ProfileForm({ user }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const tv = useTranslations('validation');

  // Schema
  const thresholdSchema = z
    .object({
      level: z.number(),
      minValue: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
      maxValue: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
      rate: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
    })
    .refine((d) => (d.maxValue as number) > (d.minValue as number), {
      message: tv('minLessThanMax'),
      path: ['maxValue'],
    });

  const schema = z
    .object({
      productivityMeasure: z.enum(['points', 'packages']),
      paymentType: z.enum(['per_hour', 'per_package']),
      nightBonusEnabled: z.boolean(),
      nightBonusRate: optionalNumber({ number: tv('number') }),
      housingBonusEnabled: z.boolean(),
      housingBonusAmount: optionalNumber({ number: tv('number') }),
      thresholds: z.array(thresholdSchema).min(1),
    })
    .superRefine((data, ctx) => {
      if (data.nightBonusEnabled) {
        if (data.nightBonusRate === undefined || data.nightBonusRate === null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: tv('required'),
            path: ['nightBonusRate'],
          });
        } else if ((data.nightBonusRate as number) < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: tv('nonNegative'),
            path: ['nightBonusRate'],
          });
        }
      }
      if (data.housingBonusEnabled) {
        if (data.housingBonusAmount === undefined || data.housingBonusAmount === null) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: tv('required'),
            path: ['housingBonusAmount'],
          });
        } else if ((data.housingBonusAmount as number) < 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: tv('nonNegative'),
            path: ['housingBonusAmount'],
          });
        }
      }
    });

  type FormInput = z.input<typeof schema>;
  type FormOutput = z.output<typeof schema>;

  // Contract (umowa o pracę) schema — reuses the same threshold shape for akord thresholds
  const akordThresholdSchema = thresholdSchema;

  const contractSchema = z.object({
    grossRate: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
      z.number().min(0, tv('nonNegative')),
    ),
    nightBonusRate: optionalNumber({ number: tv('number') }),
    overtimeDayRate: optionalNumber({ number: tv('number') }),
    overtimeNightRate: optionalNumber({ number: tv('number') }),
    akordThresholds: z.array(akordThresholdSchema).min(1),
  });
  type ContractFormInput = z.input<typeof contractSchema>;
  type ContractFormOutput = z.output<typeof contractSchema>;

  const form = useForm<FormInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      productivityMeasure: 'points',
      paymentType: 'per_hour',
      nightBonusEnabled: false,
      nightBonusRate: '' as unknown as undefined,
      housingBonusEnabled: false,
      housingBonusAmount: '' as unknown as undefined,
      thresholds: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'thresholds',
  });

  const contractForm = useForm<ContractFormInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(contractSchema) as any,
    defaultValues: {
      grossRate: '' as unknown as undefined,
      nightBonusRate: '' as unknown as undefined,
      overtimeDayRate: '' as unknown as undefined,
      overtimeNightRate: '' as unknown as undefined,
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

  const productivityMeasure = form.watch('productivityMeasure');
  const paymentType = form.watch('paymentType');
  const nightBonusEnabled = form.watch('nightBonusEnabled');
  const housingBonusEnabled = form.watch('housingBonusEnabled');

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
      thresholds: settings.thresholds.map((th) => ({
        level: th.level,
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
      grossRate: String(settings.grossRate) as unknown as undefined,
      nightBonusRate: String(settings.nightBonusRate) as unknown as undefined,
      overtimeDayRate: String(settings.overtimeDayRate) as unknown as undefined,
      overtimeNightRate: String(settings.overtimeNightRate) as unknown as undefined,
      akordThresholds: settings.akordThresholds.map((th) => ({
        level: th.level,
        minValue: String(th.minValue) as unknown as undefined,
        maxValue: String(th.maxValue) as unknown as undefined,
        rate: String(th.rate) as unknown as undefined,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractSettingsQuery.data]);

  function addThreshold() {
    const current = form.getValues('thresholds');
    if (current.length >= 12) return;
    const last = current[current.length - 1];
    const lastMax = last ? Number(last.maxValue) : 0;
    const lastRate = last ? Number(last.rate) : 25;
    append({
      level: current.length + 1,
      minValue: String(lastMax + 0.01) as unknown as undefined,
      maxValue: String(lastMax + 10) as unknown as undefined,
      rate: String(lastRate + 1) as unknown as undefined,
    });
  }

  function removeThreshold(index: number) {
    remove(index);
    setTimeout(() => {
      const updated = form.getValues('thresholds');
      updated.forEach((_, i) => {
        form.setValue(`thresholds.${i}.level`, i + 1, { shouldValidate: false });
      });
    }, 0);
  }

  function addAkordThreshold() {
    const current = contractForm.getValues('akordThresholds');
    if (current.length >= 12) return;
    const last = current[current.length - 1];
    const lastMax = last ? Number(last.maxValue) : 0;
    appendAkord({
      level: current.length + 1,
      minValue: String(lastMax + 0.01) as unknown as undefined,
      maxValue: String(lastMax + 10) as unknown as undefined,
      rate: '0' as unknown as undefined,
    });
  }

  function removeAkordThreshold(index: number) {
    removeAkordField(index);
    setTimeout(() => {
      const updated = contractForm.getValues('akordThresholds');
      updated.forEach((_, i) => {
        contractForm.setValue(`akordThresholds.${i}.level`, i + 1, { shouldValidate: false });
      });
    }, 0);
  }

  async function onValid(raw: FormInput) {
    const data = raw as unknown as FormOutput;

    const dto: UpdateSettingsDto = {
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

    try {
      await updateSettingsMutation.mutateAsync(dto);
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    }
  }

  async function onValidContract(raw: ContractFormInput) {
    const data = raw as unknown as ContractFormOutput;

    const dto: UpdateContractSettingsDto = {
      grossRate: data.grossRate,
      nightBonusRate: data.nightBonusRate ?? 0,
      overtimeDayRate: data.overtimeDayRate ?? 0,
      overtimeNightRate: data.overtimeNightRate ?? 0,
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

  if (settingsQuery.isPending) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          {tCommon('loading')}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('accountSection')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t('email')}</span>
            <span>{user.email}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t('displayName')}</span>
            <span>{user.displayName}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t('provider')}</span>
            <span>{user.provider}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('languageSection')}</CardTitle>
        </CardHeader>
        <CardContent>
          <LanguageSwitcher />
        </CardContent>
      </Card>

      <Form {...form}>
        <form
          onSubmit={
            employmentType === 'umowa_o_prace'
              ? contractForm.handleSubmit(onValidContract)
              : form.handleSubmit(onValid)
          }
        >
          <Card>
            <CardHeader>
              <CardTitle>{t('settingsSection')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 border-b pb-4">
              <Label>{t('employmentTypeLabel')}</Label>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant={employmentType !== 'umowa_o_prace' ? 'default' : 'outline'}
                  onClick={() => updateSettingsMutation.mutate({ employmentType: 'zlecenie' })}
                >
                  {tOnboarding('employmentTypeZlecenie')}
                </Button>
                <Button
                  type="button"
                  variant={employmentType === 'umowa_o_prace' ? 'default' : 'outline'}
                  onClick={() =>
                    updateSettingsMutation.mutate({ employmentType: 'umowa_o_prace' })
                  }
                >
                  {tOnboarding('employmentTypeUmowaOPrace')}
                </Button>
              </div>
            </CardContent>
            {employmentType !== 'umowa_o_prace' ? (
            <CardContent className="space-y-4 sm:space-y-6">
              <div className="space-y-2">
                <Label>{t('measureLabel')}</Label>
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant={productivityMeasure === 'points' ? 'default' : 'outline'}
                    onClick={() =>
                      form.setValue('productivityMeasure', 'points', {
                        shouldValidate: false,
                      })
                    }
                  >
                    {tOnboarding('measurePoints')}
                  </Button>
                  <Button
                    type="button"
                    variant={
                      productivityMeasure === 'packages' ? 'default' : 'outline'
                    }
                    onClick={() =>
                      form.setValue('productivityMeasure', 'packages', {
                        shouldValidate: false,
                      })
                    }
                  >
                    {tOnboarding('measurePackages')}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t('paymentLabel')}</Label>
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant={paymentType === 'per_hour' ? 'default' : 'outline'}
                    onClick={() =>
                      form.setValue('paymentType', 'per_hour', {
                        shouldValidate: false,
                      })
                    }
                  >
                    {tOnboarding('paymentPerHour')}
                  </Button>
                  <Button
                    type="button"
                    variant={paymentType === 'per_package' ? 'default' : 'outline'}
                    onClick={() =>
                      form.setValue('paymentType', 'per_package', {
                        shouldValidate: false,
                      })
                    }
                  >
                    {tOnboarding('paymentPerPackage')}
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="night-bonus-enabled">{t('nightBonusLabel')}</Label>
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
                          {t('nightBonusRateLabel')}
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
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="housing-bonus-enabled">
                    {t('housingBonusLabel')}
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
                          {t('housingBonusAmountLabel')}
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
              </div>

              <div className="space-y-3">
                <Label>{t('thresholdsSection')}</Label>
                <ThresholdsFieldArray
                  rows={fields.map((field, index) => ({
                    id: field.id,
                    renderMin: () => (
                      <FormField
                        control={form.control}
                        name={`thresholds.${index}.minValue`}
                        render={({ field: f }) => (
                          <FormItem className="min-w-0 space-y-0">
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                className="px-2"
                                {...f}
                                value={(f.value as string | undefined) ?? ''}
                                onChange={(e) => f.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ),
                    renderMax: () => (
                      <FormField
                        control={form.control}
                        name={`thresholds.${index}.maxValue`}
                        render={({ field: f }) => (
                          <FormItem className="min-w-0 space-y-0">
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                className="px-2"
                                {...f}
                                value={(f.value as string | undefined) ?? ''}
                                onChange={(e) => f.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ),
                    renderRate: () => (
                      <FormField
                        control={form.control}
                        name={`thresholds.${index}.rate`}
                        render={({ field: f }) => (
                          <FormItem className="min-w-0 space-y-0">
                            <FormControl>
                              <Input
                                type="number"
                                step="0.01"
                                className="px-2"
                                {...f}
                                value={(f.value as string | undefined) ?? ''}
                                onChange={(e) => f.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ),
                  }))}
                  onRemove={removeThreshold}
                  onAdd={addThreshold}
                  canAddMore={fields.length < 12}
                  levelLabel={tOnboarding('thresholdLevel')}
                  minLabel={tOnboarding('thresholdMin')}
                  maxLabel={tOnboarding('thresholdMax')}
                  rateLabel={tOnboarding('thresholdRate')}
                  addLabel={tOnboarding('addThreshold')}
                  maxReachedLabel={tOnboarding('maxThresholdsReached')}
                  deleteLabel={tCommon('delete')}
                />
              </div>
            </CardContent>
            ) : (
            <Form {...contractForm}>
              <CardContent className="space-y-4 sm:space-y-6">
                <FormField
                  control={contractForm.control}
                  name="grossRate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-gross-rate">{tOnboarding('grossRateLabel')}</Label>
                      <FormControl>
                        <Input
                          id="profile-gross-rate"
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
                  name="nightBonusRate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-contract-night-rate">
                        {tOnboarding('contractNightBonusRateLabel')}
                      </Label>
                      <FormControl>
                        <Input
                          id="profile-contract-night-rate"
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
                  name="overtimeDayRate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-overtime-day-rate">
                        {tOnboarding('overtimeDayRateLabel')}
                      </Label>
                      <FormControl>
                        <Input
                          id="profile-overtime-day-rate"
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
                  name="overtimeNightRate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-overtime-night-rate">
                        {tOnboarding('overtimeNightRateLabel')}
                      </Label>
                      <FormControl>
                        <Input
                          id="profile-overtime-night-rate"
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
                <div className="space-y-2">
                  <Label>{tOnboarding('akordThresholdsTitle')}</Label>
                  <ThresholdsFieldArray
                    rows={akordFields.map((field, index) => ({
                      id: field.id,
                      renderMin: () => (
                        <FormField
                          control={contractForm.control}
                          name={`akordThresholds.${index}.minValue`}
                          render={({ field: f }) => (
                            <FormItem className="min-w-0 space-y-0">
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.01"
                                  className="px-2"
                                  {...f}
                                  value={(f.value as string | undefined) ?? ''}
                                  onChange={(e) => f.onChange(e.target.value)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ),
                      renderMax: () => (
                        <FormField
                          control={contractForm.control}
                          name={`akordThresholds.${index}.maxValue`}
                          render={({ field: f }) => (
                            <FormItem className="min-w-0 space-y-0">
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.01"
                                  className="px-2"
                                  {...f}
                                  value={(f.value as string | undefined) ?? ''}
                                  onChange={(e) => f.onChange(e.target.value)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ),
                      renderRate: () => (
                        <FormField
                          control={contractForm.control}
                          name={`akordThresholds.${index}.rate`}
                          render={({ field: f }) => (
                            <FormItem className="min-w-0 space-y-0">
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.0001"
                                  className="px-2"
                                  {...f}
                                  value={(f.value as string | undefined) ?? ''}
                                  onChange={(e) => f.onChange(e.target.value)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ),
                    }))}
                    onRemove={removeAkordThreshold}
                    onAdd={addAkordThreshold}
                    canAddMore={akordFields.length < 12}
                    levelLabel={tOnboarding('thresholdLevel')}
                    minLabel={tOnboarding('thresholdMin')}
                    maxLabel={tOnboarding('thresholdMax')}
                    rateLabel={tOnboarding('thresholdRate')}
                    addLabel={tOnboarding('addThreshold')}
                    maxReachedLabel={tOnboarding('maxThresholdsReached')}
                    deleteLabel={tCommon('delete')}
                  />
                </div>
              </CardContent>
            </Form>
            )}
            <CardContent className="border-t pt-3 sm:pt-4">
              <Button
                type="submit"
                disabled={form.formState.isSubmitting || contractForm.formState.isSubmitting}
              >
                {t('saveButton')}
              </Button>
            </CardContent>
          </Card>
        </form>
      </Form>

      {employmentType === 'umowa_o_prace' && <CustomBonusesSection />}

      <Card>
        <CardHeader>
          <CardTitle>{t('dangerZone')}</CardTitle>
          <CardDescription>{t('deleteConfirmDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <DeleteAccountDialog />
        </CardContent>
      </Card>
    </div>
  );
}
