'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type {
  PaymentType,
  ProductivityMeasure,
  ThresholdDef,
  UpdateSettingsDto,
} from '@/lib/types';
import { updateSettings, completeOnboarding } from '@/lib/api/settings';
import { useRouter } from '@/i18n/navigation';

const TOTAL_STEPS = 5;

const DEFAULT_THRESHOLDS: ThresholdDef[] = [
  { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
  { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
  { level: 3, minValue: 156, maxValue: 999, rate: 33 },
];

export function OnboardingWizard() {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const [productivityMeasure, setProductivityMeasure] =
    useState<ProductivityMeasure>('points');
  const [paymentType, setPaymentType] = useState<PaymentType>('per_hour');
  const [nightBonusEnabled, setNightBonusEnabled] = useState(false);
  const [nightBonusRate, setNightBonusRate] = useState('0');
  const [housingBonusEnabled, setHousingBonusEnabled] = useState(false);
  const [housingBonusAmount, setHousingBonusAmount] = useState('0');
  const [thresholds, setThresholds] = useState<ThresholdDef[]>(
    DEFAULT_THRESHOLDS,
  );

  function next() {
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  }

  function back() {
    setStep((s) => Math.max(1, s - 1));
  }

  function updateThreshold(
    index: number,
    field: keyof ThresholdDef,
    value: number,
  ) {
    setThresholds((prev) =>
      prev.map((th, i) => (i === index ? { ...th, [field]: value } : th)),
    );
  }

  function addThreshold() {
    setThresholds((prev) => {
      if (prev.length >= 12) return prev;
      const nextLevel = prev.length + 1;
      const last = prev[prev.length - 1];
      return [
        ...prev,
        {
          level: nextLevel,
          minValue: last ? last.maxValue + 0.01 : 0,
          maxValue: last ? last.maxValue + 10 : 100,
          rate: last ? last.rate + 1 : 25,
        },
      ];
    });
  }

  function removeThreshold(index: number) {
    setThresholds((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((th, i) => ({ ...th, level: i + 1 })),
    );
  }

  async function finish() {
    setSubmitting(true);
    try {
      const dto: UpdateSettingsDto = {
        productivityMeasure,
        paymentType,
        nightBonusEnabled,
        nightBonusRate: Number(nightBonusRate) || 0,
        housingBonusEnabled,
        housingBonusAmount: Number(housingBonusAmount) || 0,
        thresholds,
      };
      await updateSettings(dto);
      await completeOnboarding();
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="mx-auto flex max-w-2xl flex-col gap-6 py-8"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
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
                    variant={
                      productivityMeasure === 'points' ? 'default' : 'outline'
                    }
                    onClick={() => setProductivityMeasure('points')}
                  >
                    {t('measurePoints')}
                  </Button>
                  <Button
                    variant={
                      productivityMeasure === 'packages'
                        ? 'default'
                        : 'outline'
                    }
                    onClick={() => setProductivityMeasure('packages')}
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
                    onClick={() => setPaymentType('per_hour')}
                  >
                    {t('paymentPerHour')}
                  </Button>
                  <Button
                    variant={
                      paymentType === 'per_package' ? 'default' : 'outline'
                    }
                    onClick={() => setPaymentType('per_package')}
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
                  <CardDescription>
                    {t('nightBonusDescription')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="night-bonus-enabled">
                      {t('nightBonusEnabled')}
                    </Label>
                    <Switch
                      id="night-bonus-enabled"
                      checked={nightBonusEnabled}
                      onCheckedChange={setNightBonusEnabled}
                    />
                  </div>
                  {nightBonusEnabled && (
                    <div className="space-y-2">
                      <Label htmlFor="night-bonus-rate">
                        {t('nightBonusRate')}
                      </Label>
                      <Input
                        id="night-bonus-rate"
                        type="number"
                        step="0.01"
                        min="0"
                        value={nightBonusRate}
                        onChange={(e) => setNightBonusRate(e.target.value)}
                      />
                    </div>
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
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="housing-bonus-enabled">
                      {t('housingBonusEnabled')}
                    </Label>
                    <Switch
                      id="housing-bonus-enabled"
                      checked={housingBonusEnabled}
                      onCheckedChange={setHousingBonusEnabled}
                    />
                  </div>
                  {housingBonusEnabled && (
                    <div className="space-y-2">
                      <Label htmlFor="housing-bonus-amount">
                        {t('housingBonusAmount')}
                      </Label>
                      <Input
                        id="housing-bonus-amount"
                        type="number"
                        step="0.01"
                        min="0"
                        value={housingBonusAmount}
                        onChange={(e) => setHousingBonusAmount(e.target.value)}
                      />
                    </div>
                  )}
                </CardContent>
              </>
            )}

            {step === 5 && (
              <>
                <CardHeader>
                  <CardTitle>{t('thresholdsTitle')}</CardTitle>
                  <CardDescription>
                    {t('thresholdsDescription')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-2 text-xs font-medium text-muted-foreground">
                    <span>{t('thresholdLevel')}</span>
                    <span>{t('thresholdMin')}</span>
                    <span>{t('thresholdMax')}</span>
                    <span>{t('thresholdRate')}</span>
                    <span />
                  </div>
                  {thresholds.map((th, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[auto_1fr_1fr_1fr_auto] items-center gap-2"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-sm font-medium">
                        {th.level}
                      </span>
                      <Input
                        type="number"
                        step="0.01"
                        value={th.minValue}
                        onChange={(e) =>
                          updateThreshold(
                            index,
                            'minValue',
                            Number(e.target.value),
                          )
                        }
                      />
                      <Input
                        type="number"
                        step="0.01"
                        value={th.maxValue}
                        onChange={(e) =>
                          updateThreshold(
                            index,
                            'maxValue',
                            Number(e.target.value),
                          )
                        }
                      />
                      <Input
                        type="number"
                        step="0.01"
                        value={th.rate}
                        onChange={(e) =>
                          updateThreshold(
                            index,
                            'rate',
                            Number(e.target.value),
                          )
                        }
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeThreshold(index)}
                        disabled={thresholds.length <= 1}
                      >
                        {tCommon('delete')}
                      </Button>
                    </div>
                  ))}
                  {thresholds.length < 12 ? (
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

        <CardContent className="flex justify-between border-t pt-4">
          <Button variant="outline" onClick={back} disabled={step === 1}>
            {tCommon('back')}
          </Button>
          {step < TOTAL_STEPS ? (
            <Button onClick={next}>{tCommon('continue')}</Button>
          ) : (
            <Button onClick={finish} disabled={submitting}>
              {t('finishButton')}
            </Button>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
