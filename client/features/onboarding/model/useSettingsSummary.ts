import { useTranslations } from 'next-intl';
import { useWatch } from 'react-hook-form';
import type { SettingsFormControl } from '@/features/pay-settings';
import { formatNumber } from '@/shared/lib/format';
import type { ScaleSegment } from '@/shared/ui/segmented-scale';

interface SummaryRow {
  label: string;
  value: string;
}

interface UseSettingsSummaryResult {
  rows: SummaryRow[];
  segments: ScaleSegment[];
}

export function useSettingsSummary(control: SettingsFormControl): UseSettingsSummaryResult {
  const t = useTranslations('onboarding');
  const [productivityMeasure, paymentType, nightBonusEnabled, housingBonusEnabled, thresholds] =
    useWatch({
      control,
      name: [
        'productivityMeasure',
        'paymentType',
        'nightBonusEnabled',
        'housingBonusEnabled',
        'thresholds',
      ],
    });

  const segments = thresholds.map(({ minValue, maxValue, rate }, index) => {
    const min = formatNumber(Number(minValue));
    const isLast = index === thresholds.length - 1;
    return {
      key: String(index),
      label: t('summaryRate', { rate: formatNumber(Number(rate)) }),
      caption: isLast
        ? t('summaryRangeOpen', { min })
        : t('summaryRange', { min, max: formatNumber(Number(maxValue)) }),
    };
  });

  const rows = [
    {
      label: t('summaryMeasureLabel'),
      value:
        productivityMeasure === 'points' ? t('summaryMeasurePoints') : t('summaryMeasurePackages'),
    },
    {
      label: t('summaryPaymentLabel'),
      value:
        paymentType === 'per_hour' ? t('summaryPaymentPerHour') : t('summaryPaymentPerPackage'),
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

  return { rows, segments };
}
