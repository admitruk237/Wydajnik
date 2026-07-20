'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import type { PaymentType } from '@/entities/settings';

interface Props {
  paymentType: PaymentType;
  onPaymentTypeChange: (value: PaymentType) => void;
}

export function PaymentStep({ paymentType, onPaymentTypeChange }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('paymentTitle')}</CardTitle>
        <CardDescription>{t('paymentDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex gap-3">
        <Button
          variant={paymentType === 'per_hour' ? 'default' : 'outline'}
          onClick={() => onPaymentTypeChange('per_hour')}
        >
          {t('paymentPerHour')}
        </Button>
        <Button
          variant={paymentType === 'per_package' ? 'default' : 'outline'}
          onClick={() => onPaymentTypeChange('per_package')}
        >
          {t('paymentPerPackage')}
        </Button>
      </CardContent>
    </>
  );
}
