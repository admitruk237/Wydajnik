'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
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
      <div className="flex gap-3">
        <Button
          type="button"
          variant={employmentType !== 'umowa_o_prace' ? 'default' : 'outline'}
          onClick={() => onEmploymentTypeChange('zlecenie')}
        >
          {tOnboarding('employmentTypeZlecenie')}
        </Button>
        <Button
          type="button"
          variant={employmentType === 'umowa_o_prace' ? 'default' : 'outline'}
          onClick={() => onEmploymentTypeChange('umowa_o_prace')}
        >
          {tOnboarding('employmentTypeUmowaOPrace')}
        </Button>
      </div>
    </CardContent>
  );
}
