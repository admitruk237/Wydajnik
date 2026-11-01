'use client';

import { useTranslations } from 'next-intl';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { SegmentedScale, type ScaleSegment } from '@/shared/ui/segmented-scale';
import { formatNumber } from '@/shared/lib/format';
import type { PaymentType, ProductivityMeasure } from '@/entities/settings';
import type { SettingsFormInput } from '../model/schema';

interface Props {
  productivityMeasure: ProductivityMeasure;
  paymentType: PaymentType;
  nightBonusEnabled: boolean;
  housingBonusEnabled: boolean;
  thresholds: SettingsFormInput['thresholds'];
}

export function ZlecenieDefaultsStep({
  productivityMeasure,
  paymentType,
  nightBonusEnabled,
  housingBonusEnabled,
  thresholds,
}: Props) {
  const t = useTranslations('onboarding');

  const segments: ScaleSegment[] = thresholds.map((threshold, index) => {
    const isLast = index === thresholds.length - 1;
    const min = formatNumber(Number(threshold.minValue));
    return {
      key: String(index),
      label: t('summaryRate', { rate: formatNumber(Number(threshold.rate)) }),
      caption: isLast
        ? t('summaryRangeOpen', { min })
        : t('summaryRange', { min, max: formatNumber(Number(threshold.maxValue)) }),
    };
  });

  const rows: { label: string; value: string }[] = [
    {
      label: t('summaryMeasureLabel'),
      value: productivityMeasure === 'points' ? t('summaryMeasurePoints') : t('summaryMeasurePackages'),
    },
    {
      label: t('summaryPaymentLabel'),
      value: paymentType === 'per_hour' ? t('summaryPaymentPerHour') : t('summaryPaymentPerPackage'),
    },
    {
      label: t('summaryNightLabel'),
      value: nightBonusEnabled ? t('summaryOn') : t('summaryOff'),
    },
    {
      label: t('summaryHousingLabel'),
      value: housingBonusEnabled ? t('summaryOn') : t('summaryOff'),
    },
  ];

  return (
    <>
      <CardHeader>
        <CardTitle>{t('summaryTitle')}</CardTitle>
        <CardDescription>{t('summaryDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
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
      </CardContent>
    </>
  );
}
