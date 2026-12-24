'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import {
  MinimumWageField,
  MonthlySalaryField,
  PersonalInfoFields,
  ThresholdsField,
  type ContractFormInput,
  type ContractFormOutput,
  type ThresholdRows,
} from '@/features/pay-settings';
import { CardContent } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { Label } from '@/shared/ui/label';

interface Props {
  form: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
  akordRows: ThresholdRows;
}

export function ContractSettingsFields({ form, akordRows }: Props) {
  const t = useTranslations('onboarding');

  return (
    <Form {...form}>
      <CardContent className="space-y-4 sm:space-y-6">
        <MonthlySalaryField control={form.control} />
        <MinimumWageField control={form.control} />
        <PersonalInfoFields control={form.control} />
        <div className="space-y-2">
          <Label>{t('akordThresholdsTitle')}</Label>
          <ThresholdsField control={form.control} name="akordThresholds" rows={akordRows} />
        </div>
      </CardContent>
    </Form>
  );
}
