'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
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
import { LanguageSwitcher } from '@/components/language-switcher';
import { DeleteAccountDialog } from '@/components/delete-account-dialog';
import { getSettings, updateSettings } from '@/lib/api/settings';
import type {
  CurrentUser,
  PaymentType,
  ProductivityMeasure,
  ThresholdDef,
  UpdateSettingsDto,
} from '@/lib/types';

interface ProfileFormProps {
  user: CurrentUser;
}

export function ProfileForm({ user }: ProfileFormProps) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [productivityMeasure, setProductivityMeasure] =
    useState<ProductivityMeasure>('points');
  const [paymentType, setPaymentType] = useState<PaymentType>('per_hour');
  const [nightBonusEnabled, setNightBonusEnabled] = useState(false);
  const [nightBonusRate, setNightBonusRate] = useState('0');
  const [housingBonusEnabled, setHousingBonusEnabled] = useState(false);
  const [housingBonusAmount, setHousingBonusAmount] = useState('0');
  const [thresholds, setThresholds] = useState<ThresholdDef[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const settings = await getSettings();
        if (cancelled) return;
        setProductivityMeasure(settings.productivityMeasure);
        setPaymentType(settings.paymentType);
        setNightBonusEnabled(settings.nightBonusEnabled);
        setNightBonusRate(String(settings.nightBonusRate));
        setHousingBonusEnabled(settings.housingBonusEnabled);
        setHousingBonusAmount(String(settings.housingBonusAmount));
        setThresholds(settings.thresholds);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const dto: UpdateSettingsDto = {
      productivityMeasure,
      paymentType,
      nightBonusEnabled,
      nightBonusRate: Number(nightBonusRate) || 0,
      housingBonusEnabled,
      housingBonusAmount: Number(housingBonusAmount) || 0,
      thresholds,
    };

    setSaving(true);
    try {
      await updateSettings(dto);
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    } finally {
      setSaving(false);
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
    <div className="flex flex-col gap-6">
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

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>{t('settingsSection')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>{t('measureLabel')}</Label>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant={
                    productivityMeasure === 'points' ? 'default' : 'outline'
                  }
                  onClick={() => setProductivityMeasure('points')}
                >
                  {tOnboarding('measurePoints')}
                </Button>
                <Button
                  type="button"
                  variant={
                    productivityMeasure === 'packages' ? 'default' : 'outline'
                  }
                  onClick={() => setProductivityMeasure('packages')}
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
                  onClick={() => setPaymentType('per_hour')}
                >
                  {tOnboarding('paymentPerHour')}
                </Button>
                <Button
                  type="button"
                  variant={
                    paymentType === 'per_package' ? 'default' : 'outline'
                  }
                  onClick={() => setPaymentType('per_package')}
                >
                  {tOnboarding('paymentPerPackage')}
                </Button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="night-bonus-enabled">
                  {t('nightBonusLabel')}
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
                    {t('nightBonusRateLabel')}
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
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="housing-bonus-enabled">
                  {t('housingBonusLabel')}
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
                    {t('housingBonusAmountLabel')}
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
            </div>

            <div className="space-y-3">
              <Label>{t('thresholdsSection')}</Label>
              <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-2 text-xs font-medium text-muted-foreground">
                <span>{tOnboarding('thresholdLevel')}</span>
                <span>{tOnboarding('thresholdMin')}</span>
                <span>{tOnboarding('thresholdMax')}</span>
                <span>{tOnboarding('thresholdRate')}</span>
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
                      updateThreshold(index, 'minValue', Number(e.target.value))
                    }
                  />
                  <Input
                    type="number"
                    step="0.01"
                    value={th.maxValue}
                    onChange={(e) =>
                      updateThreshold(index, 'maxValue', Number(e.target.value))
                    }
                  />
                  <Input
                    type="number"
                    step="0.01"
                    value={th.rate}
                    onChange={(e) =>
                      updateThreshold(index, 'rate', Number(e.target.value))
                    }
                  />
                  <Button
                    type="button"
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
          <CardContent className="border-t pt-4">
            <Button type="submit" disabled={saving}>
              {t('saveButton')}
            </Button>
          </CardContent>
        </Card>
      </form>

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
