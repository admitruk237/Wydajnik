'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { SettingsFormInput } from '../model/schema';

interface Props {
  housingBonusEnabled: boolean;
  onHousingBonusEnabledChange: (value: boolean) => void;
  control: Control<SettingsFormInput>;
}

export function HousingBonusStep({
  housingBonusEnabled,
  onHousingBonusEnabledChange,
  control,
}: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('housingBonusTitle')}</CardTitle>
        <CardDescription>{t('housingBonusDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="housing-bonus-enabled">{t('housingBonusEnabled')}</Label>
          <Switch
            id="housing-bonus-enabled"
            checked={housingBonusEnabled}
            onCheckedChange={onHousingBonusEnabledChange}
          />
        </div>
        {housingBonusEnabled && (
          <FormField
            control={control}
            name="housingBonusAmount"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="housing-bonus-amount">{t('housingBonusAmount')}</Label>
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
  );
}
