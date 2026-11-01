'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { CardContent } from '@/shared/ui/card';
import { Disclosure } from '@/shared/ui/disclosure';
import type { ContractFormInput, ContractFormOutput } from '../model/schema';
import { MonthlySalaryStep } from './MonthlySalaryStep';
import { PersonalInfoStep } from './PersonalInfoStep';
import { MinimumWageField } from './MinimumWageField';
import { AkordThresholdsStep } from './AkordThresholdsStep';

interface Props {
  contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
  akordFields: { id: string }[];
  onAddAkordThreshold: () => void;
  onRemoveAkordThreshold: (index: number) => void;
  moreSettingsOpen: boolean;
  onMoreSettingsOpenChange: (open: boolean) => void;
}

export function UmowaQuickStep({
  contractForm,
  akordFields,
  onAddAkordThreshold,
  onRemoveAkordThreshold,
  moreSettingsOpen,
  onMoreSettingsOpenChange,
}: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <MonthlySalaryStep control={contractForm.control} />
      <Disclosure
        label={t('moreSettings')}
        open={moreSettingsOpen}
        onOpenChange={onMoreSettingsOpenChange}
        inset="card"
      >
        <PersonalInfoStep contractForm={contractForm} />
        <MinimumWageField control={contractForm.control} />
        <AkordThresholdsStep
          control={contractForm.control}
          fields={akordFields}
          onAdd={onAddAkordThreshold}
          onRemove={onRemoveAkordThreshold}
        />
      </Disclosure>
      <CardContent>
        <p className="text-sm text-muted-foreground">{t('changeLater')}</p>
      </CardContent>
    </>
  );
}
