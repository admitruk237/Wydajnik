'use client';

import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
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
import { requiredNumber, optionalNumber } from '@/shared/lib/validation';
import type {
  PaymentType,
  ProductivityMeasure,
  UpdateSettingsDto,
} from '@/entities/settings';
import {
  useUpdateSettingsMutation,
  useCompleteOnboardingMutation,
} from '@/entities/settings';
import { useRouter } from '@/i18n/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { meQueryKey } from '@/entities/user';

const TOTAL_STEPS = 5;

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

  // INPUT type: what the form fields hold (strings for number inputs)
  type FormInput = z.input<typeof schema>;
  // OUTPUT type: what submit handler receives after zod parsing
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
      thresholds: [
        { level: 1, minValue: '0' as unknown as undefined, maxValue: '145.99' as unknown as undefined, rate: '28' as unknown as undefined },
        { level: 2, minValue: '146' as unknown as undefined, maxValue: '155.99' as unknown as undefined, rate: '30' as unknown as undefined },
        { level: 3, minValue: '156' as unknown as undefined, maxValue: '999' as unknown as undefined, rate: '33' as unknown as undefined },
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

  function next() {
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  }

  function back() {
    setStep((s) => Math.max(1, s - 1));
  }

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
    // Re-assign level numbers after removal
    setTimeout(() => {
      const updated = form.getValues('thresholds');
      updated.forEach((_, i) => {
        form.setValue(`thresholds.${i}.level`, i + 1, { shouldValidate: false });
      });
    }, 0);
  }

  async function onValid(raw: FormInput) {
    const data = raw as unknown as FormOutput;
    setSubmitting(true);
    try {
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
      await updateSettingsMutation.mutateAsync(dto);
      await completeOnboardingMutation.mutateAsync();
      await queryClient.invalidateQueries({ queryKey: meQueryKey });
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

              {step === 2 && (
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

              {step === 3 && (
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

              {step === 4 && (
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

              {step === 5 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('thresholdsTitle')}</CardTitle>
                    <CardDescription>{t('thresholdsDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2rem] items-center gap-1.5 text-xs font-medium text-muted-foreground sm:gap-2">
                      <span className="truncate">{t('thresholdLevel')}</span>
                      <span className="truncate">{t('thresholdMin')}</span>
                      <span className="truncate">{t('thresholdMax')}</span>
                      <span className="truncate">{t('thresholdRate')}</span>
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
                      <Button variant="outline" size="sm" onClick={addThreshold}>
                        {t('addThreshold')}
                      </Button>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        {t('maxThresholdsReached')}
                      </p>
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
            ) : (
              <Button
                onClick={form.handleSubmit(onValid)}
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
