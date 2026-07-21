'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import {
  ThresholdsFieldArray,
  MAX_THRESHOLDS,
  type ContractFormInput,
} from '@/features/onboarding';

interface Props {
  control: Control<ContractFormInput>;
  fields: { id: string }[];
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function AkordThresholdsField({ control, fields, onAdd, onRemove }: Props) {
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <div className="space-y-2">
      <Label>{tOnboarding('akordThresholdsTitle')}</Label>
      <ThresholdsFieldArray
        control={control}
        name="akordThresholds"
        fields={fields}
        rateStep="0.0001"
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
