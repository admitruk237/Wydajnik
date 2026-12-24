'use client';

import { cva } from 'class-variance-authority';
import { useTranslations } from 'next-intl';
import type { EmploymentType } from '@/entities/settings';
import { WizardStep } from './WizardStep';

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
  }
);

const EMPLOYMENT_OPTIONS = [
  { type: 'zlecenie', titleKey: 'employmentTypeZlecenie', hintKey: 'zlecenieExplain' },
  { type: 'umowa_o_prace', titleKey: 'employmentTypeUmowaOPrace', hintKey: 'umowaExplain' },
] as const;

interface Props {
  employmentType: EmploymentType;
  onEmploymentTypeChange: (type: EmploymentType) => void;
}

export function EmploymentTypeStep({ employmentType, onEmploymentTypeChange }: Props) {
  const t = useTranslations('onboarding');

  return (
    <WizardStep title={t('workTypeTitle')} description={t('workTypeDescription')}>
      <div className="grid gap-3 sm:grid-cols-2">
        {EMPLOYMENT_OPTIONS.map(({ type, titleKey, hintKey }) => (
          <button
            key={type}
            type="button"
            className={optionVariants({ selected: employmentType === type })}
            onClick={() => onEmploymentTypeChange(type)}
          >
            <span className="text-base font-semibold">{t(titleKey)}</span>
            <span className="text-sm text-muted-foreground">{t(hintKey)}</span>
          </button>
        ))}
      </div>
    </WizardStep>
  );
}
