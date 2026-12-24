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
import type { DetailedStage } from '../model/stage';
import { WizardStep } from './WizardStep';

interface Props {
  stage: DetailedStage;
  control: SettingsFormControl;
  thresholdRows: ThresholdRows;
}

export function DetailedSettingsStep({ stage, control, thresholdRows }: Props) {
  const t = useTranslations('onboarding');

  return (
    <WizardStep title={t(`${stage}Title`)} description={t(`${stage}Description`)}>
      {stage === 'measure' && <MeasureField control={control} isLabelVisible={false} />}
      {stage === 'payment' && <PaymentField control={control} isLabelVisible={false} />}
      {stage === 'nightBonus' && (
        <OptionalAmountField
          control={control}
          toggleName="nightBonusEnabled"
          amountName="nightBonusRate"
          toggleLabel={t('nightBonusEnabled')}
          amountLabel={t('nightBonusRate')}
        />
      )}
      {stage === 'housingBonus' && (
        <OptionalAmountField
          control={control}
          toggleName="housingBonusEnabled"
          amountName="housingBonusAmount"
          toggleLabel={t('housingBonusEnabled')}
          amountLabel={t('housingBonusAmount')}
        />
      )}
      {stage === 'thresholds' && (
        <ThresholdsField control={control} name="thresholds" rows={thresholdRows} />
      )}
    </WizardStep>
  );
}
