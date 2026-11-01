'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { formatCurrency, formatNumber } from '@/shared/lib/format';
import {
  calculateStayOnThreshold,
  calculatePushToNext,
  type MonthlySummary,
  type WidgetData,
} from '@/entities/entry';

interface Props {
  widgets: WidgetData;
  monthly: MonthlySummary;
  remainingWorkingDays: number;
}

export function BufferWidget({ widgets, monthly, remainingWorkingDays }: Props) {
  const t = useTranslations('dashboard');

  const stay = calculateStayOnThreshold(
    widgets.currentThreshold,
    widgets.pointsBuffer,
    widgets.avgDailyHours,
    remainingWorkingDays,
  );

  const push = calculatePushToNext({
    currentThreshold: widgets.currentThreshold,
    nextThreshold: widgets.nextThreshold,
    pointsToNext: widgets.pointsToNext,
    avgDailyHours: widgets.avgDailyHours,
    remainingWorkingDays,
    paymentType: widgets.paymentType,
    totalHours: monthly.totalHours,
    totalValue: monthly.totalValue,
  });

  const hasProjection = stay.fullyCovered || stay.restableDays !== null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold sm:text-lg">
          {t('monthProjectionTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {!hasProjection && !push.achievable && (
          <p className="text-muted-foreground">{t('projectionEmpty')}</p>
        )}

        {stay.fullyCovered && <p>{t('canRestFully')}</p>}
        {!stay.fullyCovered && stay.restableDays !== null && (
          <p>{t('canRestDays', { days: formatNumber(stay.restableDays) })}</p>
        )}
        {!stay.fullyCovered && stay.minSustainableRate !== null && (
          <p>{t('minSustainableRate', { value: formatNumber(stay.minSustainableRate) })}</p>
        )}

        {push.achievable && (
          <div className="space-y-1 border-t pt-3">
            <p className="font-medium">{t('pushToNextTitle')}</p>
            <p>
              {t('pushToNextPoints', { points: formatNumber(widgets.pointsToNext) })}
              {' — '}
              {t('pushToNextRate', { rate: formatNumber(push.requiredRatePerHour) })}
            </p>
            <p>
              {t('pushToNextBonus', {
                level: widgets.nextThreshold?.level ?? 0,
                value: formatNumber(widgets.nextThreshold?.minValue ?? null),
                amount: formatCurrency(push.thresholdBonus ?? 0),
              })}
            </p>
          </div>
        )}

        <p className="pt-1 text-xs text-muted-foreground">{t('last3DaysNote')}</p>
      </CardContent>
    </Card>
  );
}
