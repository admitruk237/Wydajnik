'use client';

import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { SettingsFormInput } from '@/features/onboarding';

type AgencyAmountName = 'vacationHourlyRate' | 'sickLeavePercent';

interface Props {
  name: AgencyAmountName;
  label: string;
  step: string;
  control: Control<SettingsFormInput>;
}

export function AgencyAmountInput({ name, label, step, control }: Props) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <Label htmlFor={`agency-${name}`}>{label}</Label>
          <FormControl>
            <Input
              id={`agency-${name}`}
              type="number"
              step={step}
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
  );
}
