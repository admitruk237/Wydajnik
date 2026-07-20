'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import {
  ThresholdsFieldArray,
  MAX_THRESHOLDS,
  type SettingsFormInput,
} from '@/features/onboarding';

interface Props {
  control: Control<SettingsFormInput>;
  fields: { id: string }[];
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function ThresholdsField({ control, fields, onAdd, onRemove }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <div className="space-y-3">
      <Label>{t('thresholdsSection')}</Label>
      <ThresholdsFieldArray
        control={control}
        name="thresholds"
        fields={fields}
        onRemove={onRemove}
        onAdd={onAdd}
        canAddMore={fields.length < MAX_THRESHOLDS}
        levelLabel={tOnboarding('thresholdLevel')}
        minLabel={tOnboarding('thresholdMin')}
        maxLabel={tOnboarding('thresholdMax')}
        rateLabel={tOnboarding('thresholdRate')}
        addLabel={tOnboarding('addThreshold')}
        maxReachedLabel={tOnboarding('maxThresholdsReached')}
        deleteLabel={tCommon('delete')}
      />
    </div>
  );
}
