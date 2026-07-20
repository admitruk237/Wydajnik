'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import type { ProductivityMeasure } from '@/entities/settings';

interface Props {
  productivityMeasure: ProductivityMeasure;
  onProductivityMeasureChange: (value: ProductivityMeasure) => void;
}

export function MeasureField({ productivityMeasure, onProductivityMeasureChange }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');

  return (
    <div className="space-y-2">
      <Label>{t('measureLabel')}</Label>
      <div className="flex gap-3">
        <Button
          type="button"
          variant={productivityMeasure === 'points' ? 'default' : 'outline'}
          onClick={() => onProductivityMeasureChange('points')}
        >
          {tOnboarding('measurePoints')}
        </Button>
        <Button
          type="button"
          variant={productivityMeasure === 'packages' ? 'default' : 'outline'}
          onClick={() => onProductivityMeasureChange('packages')}
        >
          {tOnboarding('measurePackages')}
        </Button>
      </div>
    </div>
  );
}
