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
import { Disclosure } from '@/shared/ui/disclosure';
import { Form } from '@/shared/ui/form';
import { WizardStep } from './WizardStep';

interface Props {
  form: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
  akordRows: ThresholdRows;
  moreSettingsOpen: boolean;
  onMoreSettingsOpenChange: (open: boolean) => void;
}

export function ContractSalaryStep({
  form,
  akordRows,
  moreSettingsOpen,
  onMoreSettingsOpenChange,
}: Props) {
  const t = useTranslations('onboarding');

  return (
    <Form {...form}>
      <WizardStep title={t('monthlySalaryTitle')} description={t('monthlySalaryQuickDescription')}>
        <MonthlySalaryField control={form.control} />
      </WizardStep>
      <Disclosure
        label={t('moreSettings')}
        open={moreSettingsOpen}
        onOpenChange={onMoreSettingsOpenChange}
        inset="card"
      >
        <WizardStep title={t('personalInfoTitle')} description={t('personalInfoDescription')}>
          <PersonalInfoFields control={form.control} />
        </WizardStep>
        <CardContent>
          <MinimumWageField control={form.control} />
        </CardContent>
        <WizardStep title={t('akordThresholdsTitle')} description={t('akordThresholdsDescription')}>
          <ThresholdsField control={form.control} name="akordThresholds" rows={akordRows} />
        </WizardStep>
      </Disclosure>
      <CardContent>
        <p className="text-sm text-muted-foreground">{t('changeLater')}</p>
      </CardContent>
    </Form>
  );
}
