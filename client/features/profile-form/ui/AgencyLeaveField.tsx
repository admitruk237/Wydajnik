'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import type { SettingsFormInput } from '@/features/onboarding';
import { AgencyAmountInput } from './AgencyAmountInput';

interface Props {
  agencyPaysVacation: boolean;
  agencyPaysSickLeave: boolean;
  onAgencyPaysVacationChange: (value: boolean) => void;
  onAgencyPaysSickLeaveChange: (value: boolean) => void;
  control: Control<SettingsFormInput>;
}

export function AgencyLeaveField({
  agencyPaysVacation,
  agencyPaysSickLeave,
  onAgencyPaysVacationChange,
  onAgencyPaysSickLeaveChange,
  control,
}: Props) {
  const t = useTranslations('profile');

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">{t('agencyLeaveHint')}</p>
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="agency-pays-vacation">{t('agencyPaysVacationLabel')}</Label>
        <Switch
          id="agency-pays-vacation"
          checked={agencyPaysVacation}
          onCheckedChange={onAgencyPaysVacationChange}
        />
      </div>
      {agencyPaysVacation && (
        <AgencyAmountInput
          name="vacationHourlyRate"
          label={t('vacationHourlyRateLabel')}
          step="0.01"
          control={control}
        />
      )}
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor="agency-pays-sick-leave">{t('agencyPaysSickLeaveLabel')}</Label>
        <Switch
          id="agency-pays-sick-leave"
          checked={agencyPaysSickLeave}
          onCheckedChange={onAgencyPaysSickLeaveChange}
        />
      </div>
      {agencyPaysSickLeave && (
        <AgencyAmountInput
          name="sickLeavePercent"
          label={t('sickLeavePercentLabel')}
          step="1"
          control={control}
        />
      )}
    </div>
  );
}
