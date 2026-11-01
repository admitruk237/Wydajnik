'use client';

import { useTranslations } from 'next-intl';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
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
      <SegmentedControl
        label={t('measureLabel')}
        options={[
          { value: 'points', label: tOnboarding('measurePoints') },
          { value: 'packages', label: tOnboarding('measurePackages') },
        ]}
        value={productivityMeasure}
        onChange={onProductivityMeasureChange}
      />
    </div>
  );
}
