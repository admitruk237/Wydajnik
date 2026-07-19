'use client';

import { useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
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
import {
  ThresholdsFieldArray,
  MAX_THRESHOLDS,
  createSettingsSchema,
  createContractSchema,
  computeNextThresholdRow,
  type SettingsFormInput,
  type SettingsFormOutput,
  type ContractFormInput,
  type ContractFormOutput,
} from '@/features/onboarding';
import { CustomBonusesSection } from './CustomBonusesSection';
import { useSettingsQuery, useUpdateSettingsMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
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

  const schema = useMemo(() => createSettingsSchema(tv), [tv]);
  const contractSchema = useMemo(() => createContractSchema(tv), [tv]);

  type FormInput = SettingsFormInput;
  type FormOutput = SettingsFormOutput;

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
      thresholds: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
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
      akordThresholds: settings.akordThresholds.map((th) => ({
        minValue: String(th.minValue) as unknown as undefined,
        maxValue: String(th.maxValue) as unknown as undefined,
        rate: String(th.rate) as unknown as undefined,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractSettingsQuery.data]);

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

  async function onValid(data: FormOutput) {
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

  async function onValidContract(data: ContractFormOutput) {
    const dto: UpdateContractSettingsDto = {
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
                  control={form.control}
                  name="thresholds"
                  fields={fields}
                  onRemove={removeThreshold}
                  onAdd={addThreshold}
                  canAddMore={fields.length < MAX_THRESHOLDS}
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
                  name="monthlySalary"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-monthly-salary">
                        {tOnboarding('monthlySalaryLabel')}
                      </Label>
                      <FormControl>
                        <Input
                          id="profile-monthly-salary"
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
                      <Label htmlFor="profile-minimum-wage">
                        {tOnboarding('minimumWageLabel')}
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        {tOnboarding('minimumWageHint')}
                      </p>
                      <FormControl>
                        <Input
                          id="profile-minimum-wage"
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
                <div className="flex items-center justify-between">
                  <Label htmlFor="profile-is-under-26">{tOnboarding('isUnder26Label')}</Label>
                  <Switch
                    id="profile-is-under-26"
                    checked={contractForm.watch('isUnder26')}
                    onCheckedChange={(v) =>
                      contractForm.setValue('isUnder26', v, { shouldValidate: false })
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="profile-ppk-enabled">{tOnboarding('ppkEnabledLabel')}</Label>
                  <Switch
                    id="profile-ppk-enabled"
                    checked={contractForm.watch('ppkEnabled')}
                    onCheckedChange={(v) =>
                      contractForm.setValue('ppkEnabled', v, { shouldValidate: false })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>{tOnboarding('akordThresholdsTitle')}</Label>
                  <ThresholdsFieldArray
                    control={contractForm.control}
                    name="akordThresholds"
                    fields={akordFields}
                    rateStep="0.0001"
                    onRemove={removeAkordThreshold}
                    onAdd={addAkordThreshold}
                    canAddMore={akordFields.length < MAX_THRESHOLDS}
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
