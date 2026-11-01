import { useTranslations } from 'next-intl';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import {
  calculatePushToNext,
  type MonthlySummary,
  type WidgetData,
} from '@/entities/entry';

interface Props {
  widgets: WidgetData;
  monthly: MonthlySummary;
  currency: string;
  remainingWorkingDays: number;
}

export function ThresholdPush({ widgets, monthly, currency, remainingWorkingDays }: Props) {
  const t = useTranslations('dashboard');
  const { nextThreshold } = widgets;

  const push = calculatePushToNext({
    currentThreshold: widgets.currentThreshold,
    nextThreshold,
    pointsToNext: widgets.pointsToNext,
    avgDailyHours: widgets.avgDailyHours,
    remainingWorkingDays,
    paymentType: widgets.paymentType,
    totalHours: monthly.totalHours,
    totalValue: monthly.totalValue,
  });

  if (!push.achievable) return null;

  return (
    <section className="space-y-1 border-t pt-3 text-sm text-muted-foreground">
      <h3 className="font-medium text-foreground">{t('pushToNextTitle')}</h3>
      <p>{t('pushToNextRateDetailed', { rate: formatNumber(push.requiredRatePerHour) })}</p>
      <p>{t('pushToNextPointsDetailed', { points: formatNumber(widgets.pointsToNext) })}</p>
      <p>
        {t('pushToNextBonus', {
          level: nextThreshold?.level ?? 0,
          value: formatNumber(nextThreshold?.minValue ?? null),
          amount: formatCurrency(push.thresholdBonus ?? 0, currency),
        })}
      </p>
    </section>
  );
}
