'use client';

import { useTranslations } from 'next-intl';
import { SwitchField } from '@/shared/ui/switch-field';
import type { ContractFormControl } from '../model/schema';

interface Props {
  control: ContractFormControl;
}

export function PersonalInfoFields({ control }: Props) {
  const t = useTranslations('onboarding');

  return (
    <div className="space-y-4 sm:space-y-6">
      <SwitchField control={control} name="isUnder26" label={t('isUnder26Label')} />
      <SwitchField control={control} name="ppkEnabled" label={t('ppkEnabledLabel')} />
      <SwitchField control={control} name="elevatedTaxCosts" label={t('elevatedTaxCostsLabel')} />
    </div>
  );
}
