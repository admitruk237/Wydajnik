'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import type { EmploymentType } from '@/entities/settings';

interface Props {
  employmentType: EmploymentType;
  onEmploymentTypeChange: (type: EmploymentType) => void;
}

export function EmploymentTypeStep({ employmentType, onEmploymentTypeChange }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('employmentTypeTitle')}</CardTitle>
        <CardDescription>{t('employmentTypeDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex gap-3">
        <Button
          type="button"
          variant={employmentType === 'zlecenie' ? 'default' : 'outline'}
          onClick={() => onEmploymentTypeChange('zlecenie')}
        >
          {t('employmentTypeZlecenie')}
        </Button>
        <Button
          type="button"
          variant={employmentType === 'umowa_o_prace' ? 'default' : 'outline'}
          onClick={() => onEmploymentTypeChange('umowa_o_prace')}
        >
          {t('employmentTypeUmowaOPrace')}
        </Button>
      </CardContent>
    </>
  );
}
