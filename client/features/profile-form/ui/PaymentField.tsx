'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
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
      <div className="flex gap-3">
        <Button
          type="button"
          variant={paymentType === 'per_hour' ? 'default' : 'outline'}
          onClick={() => onPaymentTypeChange('per_hour')}
        >
          {tOnboarding('paymentPerHour')}
        </Button>
        <Button
          type="button"
          variant={paymentType === 'per_package' ? 'default' : 'outline'}
          onClick={() => onPaymentTypeChange('per_package')}
        >
          {tOnboarding('paymentPerPackage')}
        </Button>
      </div>
    </div>
  );
}
