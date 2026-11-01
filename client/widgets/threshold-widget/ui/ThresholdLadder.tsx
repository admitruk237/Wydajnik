import { useTranslations } from 'next-intl';
import { SegmentedScale, type ScaleSegment } from '@/shared/ui/segmented-scale';
import { formatNumber } from '@/shared/lib/format';
import type { ProductivityMeasure } from '@/entities/settings';
import { formatRate, type LadderMarker } from '../model/ladder';

interface Props {
  segments: ScaleSegment[];
  activeIndex: number | null;
  activeProgress: number;
  marker: LadderMarker;
  measure: ProductivityMeasure;
  currency: string;
}

export function ThresholdLadder({
  segments,
  activeIndex,
  activeProgress,
  marker,
  measure,
  currency,
}: Props) {
  const t = useTranslations('dashboard');

  function markerLabel(): string {
    if (marker.kind === 'top') return t('ladderTop');
    if (marker.kind === 'noData') return t('ladderNoData');
    return t('ladderToNext', {
      level: marker.level,
      delta: formatNumber(marker.delta),
      measure,
      rate: `${formatRate(marker.rate)} ${currency}`,
    });
  }

  return (
    <SegmentedScale
      segments={segments}
      activeIndex={activeIndex}
      activeProgress={activeProgress}
      markerLabel={markerLabel()}
      ariaLabel={t('ladderTitle')}
    />
  );
}
