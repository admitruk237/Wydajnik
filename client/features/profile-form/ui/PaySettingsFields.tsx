'use client';

import { useTranslations } from 'next-intl';
import {
  MeasureField,
  OptionalAmountField,
  PaymentField,
  ThresholdsField,
  type SettingsFormControl,
  type ThresholdRows,
} from '@/features/pay-settings';
import { CardContent } from '@/shared/ui/card';
import { Label } from '@/shared/ui/label';

interface Props {
  control: SettingsFormControl;
  thresholdRows: ThresholdRows;
}

export function PaySettingsFields({ control, thresholdRows }: Props) {
  const t = useTranslations('profile');

  return (
    <CardContent className="space-y-4 sm:space-y-6">
      <MeasureField control={control} />
      <PaymentField control={control} />
      <OptionalAmountField
        control={control}
        toggleName="nightBonusEnabled"
        amountName="nightBonusRate"
        toggleLabel={t('nightBonusLabel')}
        amountLabel={t('nightBonusRateLabel')}
      />
      <OptionalAmountField
        control={control}
        toggleName="housingBonusEnabled"
        amountName="housingBonusAmount"
        toggleLabel={t('housingBonusLabel')}
        amountLabel={t('housingBonusAmountLabel')}
      />
      <div className="space-y-4">
        <p className="text-xs text-muted-foreground">{t('agencyLeaveHint')}</p>
        <OptionalAmountField
          control={control}
          toggleName="agencyPaysVacation"
          amountName="vacationHourlyRate"
          toggleLabel={t('agencyPaysVacationLabel')}
          amountLabel={t('vacationHourlyRateLabel')}
        />
        <OptionalAmountField
          control={control}
          toggleName="agencyPaysSickLeave"
          amountName="sickLeavePercent"
          toggleLabel={t('agencyPaysSickLeaveLabel')}
          amountLabel={t('sickLeavePercentLabel')}
          step="1"
        />
      </div>
      <div className="space-y-3">
        <Label>{t('thresholdsSection')}</Label>
        <ThresholdsField control={control} name="thresholds" rows={thresholdRows} />
      </div>
    </CardContent>
  );
}
