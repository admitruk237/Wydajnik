'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { ContractFormInput } from '@/features/onboarding';

interface Props {
  control: Control<ContractFormInput>;
}

export function SalaryFields({ control }: Props) {
  const tOnboarding = useTranslations('onboarding');

  return (
    <>
      <FormField
        control={control}
        name="monthlySalary"
        render={({ field }) => (
          <FormItem>
            <Label htmlFor="profile-monthly-salary">{tOnboarding('monthlySalaryLabel')}</Label>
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
        control={control}
        name="minimumWage"
        render={({ field }) => (
          <FormItem>
            <Label htmlFor="profile-minimum-wage">{tOnboarding('minimumWageLabel')}</Label>
            <p className="text-xs text-muted-foreground">{tOnboarding('minimumWageHint')}</p>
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
    </>
  );
}
