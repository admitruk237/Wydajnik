'use client';

import { useTranslations } from 'next-intl';
import { Label } from '@/shared/ui/label';
import { SegmentedControl } from '@/shared/ui/segmented-control';
import { CardContent } from '@/shared/ui/card';
import type { EmploymentType } from '@/entities/settings';

interface Props {
  employmentType: EmploymentType | undefined;
  onEmploymentTypeChange: (type: EmploymentType) => void;
}

export function EmploymentTypeToggle({ employmentType, onEmploymentTypeChange }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');

  return (
    <CardContent className="space-y-2 border-b pb-4">
      <Label>{t('employmentTypeLabel')}</Label>
      <SegmentedControl
        label={t('employmentTypeLabel')}
        options={[
          { value: 'zlecenie', label: tOnboarding('employmentTypeZlecenie') },
          { value: 'umowa_o_prace', label: tOnboarding('employmentTypeUmowaOPrace') },
        ]}
        value={employmentType ?? 'zlecenie'}
        onChange={onEmploymentTypeChange}
      />
    </CardContent>
  );
}
