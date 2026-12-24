'use client';

import { useTranslations } from 'next-intl';
import { NumberField } from '@/shared/ui/number-field';
import type { ContractFormControl } from '../model/schema';

interface Props {
  control: ContractFormControl;
}

export function MinimumWageField({ control }: Props) {
  const t = useTranslations('onboarding');

  return (
    <NumberField
      control={control}
      name="minimumWage"
      label={t('minimumWageLabel')}
      hint={t('minimumWageHint')}
    />
  );
}
