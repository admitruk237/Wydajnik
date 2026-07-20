'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import type { ProductivityMeasure } from '@/entities/settings';

interface Props {
  productivityMeasure: ProductivityMeasure;
  onProductivityMeasureChange: (value: ProductivityMeasure) => void;
}

export function MeasureStep({ productivityMeasure, onProductivityMeasureChange }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('measureTitle')}</CardTitle>
        <CardDescription>{t('measureDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex gap-3">
        <Button
          variant={productivityMeasure === 'points' ? 'default' : 'outline'}
          onClick={() => onProductivityMeasureChange('points')}
        >
          {t('measurePoints')}
        </Button>
        <Button
          variant={productivityMeasure === 'packages' ? 'default' : 'outline'}
          onClick={() => onProductivityMeasureChange('packages')}
        >
          {t('measurePackages')}
        </Button>
      </CardContent>
    </>
  );
}
