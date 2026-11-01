import { useTranslations } from 'next-intl';
import {
  formatHours,
  formatNumber,
  formatNumberWithUnit,
  splitHoursMinutes,
} from '@/shared/lib/format';
import { calculateStayOnThreshold, type WidgetData } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import type { StatItem } from '../ui/ThresholdStats';

interface Params {
  widgets: WidgetData;
  settings: UserSettings;
  remainingWorkingDays: number;
}

export function useThresholdStats({
  widgets,
  settings,
  remainingWorkingDays,
}: Params): StatItem[] {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  const { restableHours } = calculateStayOnThreshold(
    widgets.currentThreshold,
    widgets.pointsBuffer,
    null,
    0,
  );

  const items: StatItem[] = [];

  if (settings.nightBonusEnabled) {
    items.push({
      key: 'nightBonus',
      label: t('nightBonusRate'),
      value: formatNumberWithUnit(settings.nightBonusRate, settings.currency),
    });
  }
  if (settings.housingBonusEnabled) {
    items.push({
      key: 'housingBonus',
      label: t('housingBonusAmount'),
      value: formatNumberWithUnit(settings.housingBonusAmount, settings.currency),
    });
  }
  items.push(
    { key: 'buffer', label: t('pointsBuffer'), value: formatNumber(widgets.pointsBuffer) },
    {
      key: 'bufferPerHour',
      label: t('pointsBufferPerHour'),
      value: formatNumber(widgets.pointsBufferPerHour),
    },
  );
  if (restableHours !== null) {
    const restable = splitHoursMinutes(restableHours);
    items.push({
      key: 'bufferHours',
      label: t('pointsBufferHours'),
      value: `${restable.hours} ${tCommon('hours')} ${restable.minutes} ${tCommon('minutes')}`,
    });
  }
  items.push({
    key: 'remainingDays',
    label: t('remainingWorkingDays'),
    value: String(remainingWorkingDays),
  });
  if (widgets.avgDailyHours !== null) {
    items.push({
      key: 'avgDailyHours',
      label: t('avgDailyHours'),
      value: formatHours(widgets.avgDailyHours),
    });
  }

  return items;
}
