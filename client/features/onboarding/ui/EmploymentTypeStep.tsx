'use client';

import { useTranslations } from 'next-intl';
import { cva } from 'class-variance-authority';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import type { EmploymentType } from '@/entities/settings';

const optionVariants = cva(
  'flex flex-col gap-1 rounded-lg border bg-card p-4 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
  {
    variants: {
      selected: {
        true: 'border-primary',
        false: 'border-input',
      },
    },
    defaultVariants: { selected: false },
  },
);

interface Props {
  employmentType: EmploymentType;
  onEmploymentTypeChange: (type: EmploymentType) => void;
}

export function EmploymentTypeStep({ employmentType, onEmploymentTypeChange }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('workTypeTitle')}</CardTitle>
        <CardDescription>{t('workTypeDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          className={optionVariants({ selected: employmentType === 'zlecenie' })}
          onClick={() => onEmploymentTypeChange('zlecenie')}
        >
          <span className="text-base font-semibold">{t('employmentTypeZlecenie')}</span>
          <span className="text-sm text-muted-foreground">{t('zlecenieExplain')}</span>
        </button>
        <button
          type="button"
          className={optionVariants({ selected: employmentType === 'umowa_o_prace' })}
          onClick={() => onEmploymentTypeChange('umowa_o_prace')}
        >
          <span className="text-base font-semibold">{t('employmentTypeUmowaOPrace')}</span>
          <span className="text-sm text-muted-foreground">{t('umowaExplain')}</span>
        </button>
      </CardContent>
    </>
  );
}
