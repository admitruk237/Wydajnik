'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { CardContent } from '@/shared/ui/card';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { ContractFormInput } from '../model/schema';

interface Props {
  control: Control<ContractFormInput>;
}

export function MinimumWageField({ control }: Props) {
  const t = useTranslations('onboarding');

  return (
    <CardContent>
      <FormField
        control={control}
        name="minimumWage"
        render={({ field }) => (
          <FormItem>
            <Label htmlFor="minimum-wage">{t('minimumWageLabel')}</Label>
            <p className="text-xs text-muted-foreground">{t('minimumWageHint')}</p>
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
  );
}
