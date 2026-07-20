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
  nightBonusEnabled: boolean;
  onNightBonusEnabledChange: (value: boolean) => void;
  control: Control<SettingsFormInput>;
}

export function NightBonusStep({
  nightBonusEnabled,
  onNightBonusEnabledChange,
  control,
}: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('nightBonusTitle')}</CardTitle>
        <CardDescription>{t('nightBonusDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="night-bonus-enabled">{t('nightBonusEnabled')}</Label>
          <Switch
            id="night-bonus-enabled"
            checked={nightBonusEnabled}
            onCheckedChange={onNightBonusEnabledChange}
          />
        </div>
        {nightBonusEnabled && (
          <FormField
            control={control}
            name="nightBonusRate"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="night-bonus-rate">{t('nightBonusRate')}</Label>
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
  );
}
