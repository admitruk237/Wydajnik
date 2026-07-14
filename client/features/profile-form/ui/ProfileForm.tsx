'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Trash2 } from 'lucide-react';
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
import { getSettings, updateSettings } from '@/entities/settings';
import { requiredNumber, optionalNumber } from '@/shared/lib/validation';
import type { CurrentUser } from '@/entities/user';
import type {
  PaymentType,
  ProductivityMeasure,
  UpdateSettingsDto,
} from '@/entities/settings';

interface Props {
  user: CurrentUser;
}

export function ProfileForm({ user }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const tv = useTranslations('validation');

  const [loading, setLoading] = useState(true);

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

  const productivityMeasure = form.watch('productivityMeasure');
  const paymentType = form.watch('paymentType');
  const nightBonusEnabled = form.watch('nightBonusEnabled');
  const housingBonusEnabled = form.watch('housingBonusEnabled');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const settings = await getSettings();
        if (cancelled) return;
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
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [form]);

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
      await updateSettings(dto);
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    }
  }

  if (loading) {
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
        <form onSubmit={form.handleSubmit(onValid)}>
          <Card>
            <CardHeader>
              <CardTitle>{t('settingsSection')}</CardTitle>
            </CardHeader>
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
                <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2rem] items-center gap-1.5 text-xs font-medium text-muted-foreground sm:gap-2">
                  <span className="truncate">{tOnboarding('thresholdLevel')}</span>
                  <span className="truncate">{tOnboarding('thresholdMin')}</span>
                  <span className="truncate">{tOnboarding('thresholdMax')}</span>
                  <span className="truncate">{tOnboarding('thresholdRate')}</span>
                  <span />
                </div>
                {fields.map((field, index) => (
                  <div key={field.id} className="space-y-1">
                    <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2rem] items-start gap-1.5 sm:gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-sm font-medium">
                        {index + 1}
                      </span>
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
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        aria-label={tCommon('delete')}
                        onClick={() => removeThreshold(index)}
                        disabled={fields.length <= 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {fields.length < 12 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addThreshold}
                  >
                    {tOnboarding('addThreshold')}
                  </Button>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    {tOnboarding('maxThresholdsReached')}
                  </p>
                )}
              </div>
            </CardContent>
            <CardContent className="border-t pt-3 sm:pt-4">
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {t('saveButton')}
              </Button>
            </CardContent>
          </Card>
        </form>
      </Form>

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
