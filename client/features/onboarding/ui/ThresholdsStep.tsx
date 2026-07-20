'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { ThresholdsFieldArray } from './ThresholdsFieldArray';
import { MAX_THRESHOLDS, type SettingsFormInput } from '../model/schema';

interface Props {
  control: Control<SettingsFormInput>;
  fields: { id: string }[];
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function ThresholdsStep({ control, fields, onAdd, onRemove }: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('thresholdsTitle')}</CardTitle>
        <CardDescription>{t('thresholdsDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ThresholdsFieldArray
          control={control}
          name="thresholds"
          fields={fields}
          onRemove={onRemove}
          onAdd={onAdd}
          canAddMore={fields.length < MAX_THRESHOLDS}
          levelLabel={t('thresholdLevel')}
          minLabel={t('thresholdMin')}
          maxLabel={t('thresholdMax')}
          rateLabel={t('thresholdRate')}
          addLabel={t('addThreshold')}
          maxReachedLabel={t('maxThresholdsReached')}
          deleteLabel={tCommon('delete')}
        />
      </CardContent>
    </>
  );
}
