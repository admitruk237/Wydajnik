'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { ThresholdsFieldArray } from './ThresholdsFieldArray';
import { MAX_THRESHOLDS, type ContractFormInput } from '../model/schema';

interface Props {
  control: Control<ContractFormInput>;
  fields: { id: string }[];
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function AkordThresholdsStep({ control, fields, onAdd, onRemove }: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('akordThresholdsTitle')}</CardTitle>
        <CardDescription>{t('akordThresholdsDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ThresholdsFieldArray
          control={control}
          name="akordThresholds"
          fields={fields}
          rateStep="0.0001"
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
