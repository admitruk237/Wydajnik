'use client';

import { useTranslations } from 'next-intl';
import { ChoiceField } from '@/shared/ui/choice-field';
import type { SettingsFormControl } from '../model/schema';

interface Props {
  control: SettingsFormControl;
  isLabelVisible?: boolean;
}

export function MeasureField({ control, isLabelVisible }: Props) {
  const t = useTranslations('onboarding');
  const tProfile = useTranslations('profile');

  return (
    <ChoiceField
      control={control}
      name="productivityMeasure"
      label={tProfile('measureLabel')}
      isLabelVisible={isLabelVisible}
      options={[
        { value: 'points', label: t('measurePoints') },
        { value: 'packages', label: t('measurePackages') },
      ]}
    />
  );
}
