'use client';

import { useTranslations } from 'next-intl';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import type { PaymentType } from '@/entities/settings';

interface Props {
  paymentType: PaymentType;
  onPaymentTypeChange: (value: PaymentType) => void;
}

export function PaymentField({ paymentType, onPaymentTypeChange }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');

  return (
    <div className="space-y-2">
      <Label>{t('paymentLabel')}</Label>
      <SegmentedControl
        label={t('paymentLabel')}
        options={[
          { value: 'per_hour', label: tOnboarding('paymentPerHour') },
          { value: 'per_package', label: tOnboarding('paymentPerPackage') },
        ]}
        value={paymentType}
        onChange={onPaymentTypeChange}
      />
    </div>
  );
}
