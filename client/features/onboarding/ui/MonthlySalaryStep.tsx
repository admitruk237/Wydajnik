'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { ContractFormInput } from '../model/schema';

interface Props {
  control: Control<ContractFormInput>;
}

export function MonthlySalaryStep({ control }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('monthlySalaryTitle')}</CardTitle>
        <CardDescription>{t('monthlySalaryDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        <FormField
          control={control}
          name="monthlySalary"
          render={({ field }) => (
            <FormItem>
              <Label htmlFor="monthly-salary">{t('monthlySalaryLabel')}</Label>
              <FormControl>
                <Input
                  id="monthly-salary"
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
    </>
  );
}
