'use client';

import { useTranslations } from 'next-intl';
import type { SettingsFormControl } from '@/features/pay-settings';
import { SegmentedScale } from '@/shared/ui/segmented-scale';
import { useSettingsSummary } from '../model/useSettingsSummary';
import { WizardStep } from './WizardStep';

interface Props {
  control: SettingsFormControl;
}

export function SettingsSummaryStep({ control }: Props) {
  const t = useTranslations('onboarding');
  const { rows, segments } = useSettingsSummary(control);

  return (
    <WizardStep title={t('summaryTitle')} description={t('summaryDescription')}>
      <div className="flex flex-col gap-6">
        <dl className="divide-y">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4 py-2 text-sm">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>
        <SegmentedScale
          segments={segments}
          activeIndex={null}
          activeProgress={0}
          markerLabel={t('summaryLadderHint')}
          ariaLabel={t('summaryLadderLabel')}
        />
        <p className="text-sm text-muted-foreground">{t('changeLater')}</p>
      </div>
    </WizardStep>
  );
}
