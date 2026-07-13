'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatNumber } from '@/lib/format';
import { calculateStayOnThreshold, calculatePushToNext } from '@/lib/projection';
import type { MonthlySummary, WidgetData } from '@/lib/types';

interface BufferWidgetProps {
  widgets: WidgetData;
  monthly: MonthlySummary;
  remainingWorkingDays: number;
}

export function BufferWidget({
  widgets,
  monthly,
  remainingWorkingDays,
}: BufferWidgetProps) {
  const t = useTranslations('dashboard');

  const stay = calculateStayOnThreshold(
    widgets.currentThreshold,
    widgets.pointsBuffer,
    widgets.avgDailyHours,
    remainingWorkingDays,
  );

  const push = calculatePushToNext({
    nextThreshold: widgets.nextThreshold,
    pointsToNext: widgets.pointsToNext,
    avgDailyHours: widgets.avgDailyHours,
    remainingWorkingDays,
    paymentType: widgets.paymentType,
    totalHours: monthly.totalHours,
    totalValue: monthly.totalValue,
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {t('monthProjectionTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {t('remainingWorkingDays')}: {remainingWorkingDays}
        </p>

        {stay.fullyCovered ? (
          <p className="text-sm">{t('canRestFully')}</p>
        ) : (
          <div className="space-y-1">
            <p className="text-sm">
              {t('canRestDays', { days: formatNumber(stay.restableDays) })}
            </p>
            {stay.minSustainableRate !== null && (
              <p className="text-sm">
                {t('minSustainableRate', {
                  value: formatNumber(stay.minSustainableRate),
                })}
              </p>
            )}
          </div>
        )}

        {push.achievable && (
          <div className="space-y-1 border-t pt-2">
            <p className="text-sm font-semibold">{t('pushToNextTitle')}</p>
            <p className="text-sm">
              {t('pushToNextPoints', {
                points: formatNumber(push.totalPointsNeeded),
              })}
              {' — '}
              {t('pushToNextRate', {
                rate: formatNumber(push.requiredRatePerHour),
              })}
            </p>
            <p className="text-sm">
              {t('pushToNextEarnings', {
                amount: formatCurrency(push.potentialMonthlyEarnings ?? 0),
              })}
            </p>
          </div>
        )}

        <p className="text-xs text-muted-foreground">{t('last3DaysNote')}</p>
      </CardContent>
    </Card>
  );
}
