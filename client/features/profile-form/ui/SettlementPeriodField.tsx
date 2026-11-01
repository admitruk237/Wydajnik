'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import { FormControl, FormField, FormItem } from '@/shared/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui/select';
import { SETTLEMENT_PERIOD_OPTIONS } from '@/entities/contract-settings';
import type { ContractFormInput } from '@/features/onboarding';

interface Props {
  control: Control<ContractFormInput>;
}

export function SettlementPeriodField({ control }: Props) {
  const t = useTranslations('profile');

  return (
    <FormField
      control={control}
      name="settlementPeriodMonths"
      render={({ field }) => (
        <FormItem>
          <Label htmlFor="profile-settlement-period">{t('settlementPeriodLabel')}</Label>
          <p className="text-xs text-muted-foreground">{t('settlementPeriodHint')}</p>
          <Select
            value={field.value === undefined ? undefined : String(field.value)}
            onValueChange={(value) => field.onChange(Number(value))}
          >
            <FormControl>
              <SelectTrigger id="profile-settlement-period">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {SETTLEMENT_PERIOD_OPTIONS.map((months) => (
                <SelectItem key={months} value={String(months)}>
                  {t('settlementPeriodOption', { months })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormItem>
      )}
    />
  );
}
