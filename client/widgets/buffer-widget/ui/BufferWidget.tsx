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

export function BufferWidget({
  widgets,
  monthly,
  remainingWorkingDays,
}: Props) {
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

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-muted-foreground sm:text-sm">
          {t('monthProjectionTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 sm:space-y-3">
        <p className="text-xs text-muted-foreground sm:text-sm">
          {t('remainingWorkingDays')}: {remainingWorkingDays}
        </p>

        {stay.fullyCovered ? (
          <p className="text-xs sm:text-sm">{t('canRestFully')}</p>
        ) : (
          <div className="space-y-0.5 sm:space-y-1">
            <p className="text-xs sm:text-sm">
              {t('canRestDays', { days: formatNumber(stay.restableDays) })}
            </p>
            {stay.minSustainableRate !== null && (
              <p className="text-xs sm:text-sm">
                {t('minSustainableRate', {
                  value: formatNumber(stay.minSustainableRate),
                })}
              </p>
            )}
          </div>
        )}

        {push.achievable && (
          <div className="space-y-0.5 border-t pt-2 sm:space-y-1">
            <p className="text-xs font-semibold sm:text-sm">{t('pushToNextTitle')}</p>
            <p className="text-xs sm:text-sm">
              {t('pushToNextPoints', {
                points: formatNumber(widgets.pointsToNext),
              })}
              {' — '}
              {t('pushToNextRate', {
                rate: formatNumber(push.requiredRatePerHour),
              })}
            </p>
            <p className="text-xs sm:text-sm">
              {t('pushToNextBonus', {
                level: widgets.nextThreshold?.level ?? 0,
                value: formatNumber(widgets.nextThreshold?.minValue ?? null),
                amount: formatCurrency(push.thresholdBonus ?? 0),
              })}
            </p>
          </div>
        )}

        <p className="text-[10px] text-muted-foreground sm:text-xs">{t('last3DaysNote')}</p>
      </CardContent>
    </Card>
  );
}
