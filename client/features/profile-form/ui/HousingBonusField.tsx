'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { SettingsFormInput } from '@/features/onboarding';

interface Props {
  housingBonusEnabled: boolean;
  onHousingBonusEnabledChange: (value: boolean) => void;
  control: Control<SettingsFormInput>;
}

export function HousingBonusField({
  housingBonusEnabled,
  onHousingBonusEnabledChange,
  control,
}: Props) {
  const t = useTranslations('profile');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="housing-bonus-enabled">{t('housingBonusLabel')}</Label>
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
              <Label htmlFor="housing-bonus-amount">{t('housingBonusAmountLabel')}</Label>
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
  );
}
