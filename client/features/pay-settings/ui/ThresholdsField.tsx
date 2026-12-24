'use client';

import { useTranslations } from 'next-intl';
import type { Control, FieldValues } from 'react-hook-form';
import { AKORD_RATE_STEP, MAX_THRESHOLDS } from '../model/constants';
import type { ThresholdRows } from '../model/thresholdRows';
import { ThresholdsFieldArray } from './ThresholdsFieldArray';

interface Props<T extends FieldValues, TOutput> {
  control: Control<T, unknown, TOutput>;
  name: 'thresholds' | 'akordThresholds';
  rows: ThresholdRows;
}

export function ThresholdsField<T extends FieldValues, TOutput>({
  control,
  name,
  rows,
}: Props<T, TOutput>) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <ThresholdsFieldArray
      control={control}
      name={name}
      fields={rows.fields}
      rateStep={name === 'akordThresholds' ? AKORD_RATE_STEP : undefined}
      onAdd={rows.addRow}
      onRemove={rows.removeRow}
      canAddMore={rows.fields.length < MAX_THRESHOLDS}
      labels={{
        level: t('thresholdLevel'),
        min: t('thresholdMin'),
        max: t('thresholdMax'),
        rate: t('thresholdRate'),
        add: t('addThreshold'),
        maxReached: t('maxThresholdsReached'),
        remove: tCommon('delete'),
      }}
    />
  );
}
