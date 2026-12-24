'use client';

import { useTranslations } from 'next-intl';
import { ChoiceField } from '@/shared/ui/choice-field';
import type { SettingsFormControl } from '../model/schema';

interface Props {
  control: SettingsFormControl;
  isLabelVisible?: boolean;
}

export function PaymentField({ control, isLabelVisible }: Props) {
  const t = useTranslations('onboarding');
  const tProfile = useTranslations('profile');

  return (
    <ChoiceField
      control={control}
      name="paymentType"
      label={tProfile('paymentLabel')}
      isLabelVisible={isLabelVisible}
      options={[
        { value: 'per_hour', label: t('paymentPerHour') },
        { value: 'per_package', label: t('paymentPerPackage') },
      ]}
    />
  );
}
