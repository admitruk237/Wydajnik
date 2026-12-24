'use client';

import { useWatch } from 'react-hook-form';
import { NumberField } from '@/shared/ui/number-field';
import { SwitchField } from '@/shared/ui/switch-field';
import type { SettingsFormControl } from '../model/schema';

interface Props {
  control: SettingsFormControl;
  toggleName:
    'nightBonusEnabled' | 'housingBonusEnabled' | 'agencyPaysVacation' | 'agencyPaysSickLeave';
  amountName: 'nightBonusRate' | 'housingBonusAmount' | 'vacationHourlyRate' | 'sickLeavePercent';
  toggleLabel: string;
  amountLabel: string;
  step?: string;
}

export function OptionalAmountField({
  control,
  toggleName,
  amountName,
  toggleLabel,
  amountLabel,
  step,
}: Props) {
  const isEnabled = useWatch({ control, name: toggleName });

  return (
    <div className="space-y-4">
      <SwitchField control={control} name={toggleName} label={toggleLabel} />
      {isEnabled && (
        <NumberField control={control} name={amountName} label={amountLabel} step={step} />
      )}
    </div>
  );
}
