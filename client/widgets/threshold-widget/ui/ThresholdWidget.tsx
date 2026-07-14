'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/shared/ui/card';
import { formatHours, formatNumber, splitHoursMinutes } from '@/shared/lib/format';
import {
  calculateStayOnThreshold,
  calculatePushToNext,
  type MonthlySummary,
  type WidgetData,
} from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';

interface Props {
  widgets: WidgetData;
  settings: UserSettings;
  monthly: MonthlySummary;
  remainingWorkingDays: number;
}

export function ThresholdWidget({
  widgets,
  settings,
  monthly,
  remainingWorkingDays,
}: Props) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  const { restableHours } = calculateStayOnThreshold(
    widgets.currentThreshold,
    widgets.pointsBuffer,
    null,
    0,
  );
  const restable =
    restableHours !== null ? splitHoursMinutes(restableHours) : null;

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
      <CardContent className="space-y-4 pt-6">
        <p className="text-2xl font-bold">
          {widgets.currentThreshold
            ? `${t('exactProductivity')}: ${formatNumber(widgets.productivity)}`
            : t('noThreshold')}
        </p>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            {widgets.currentThreshold && (
              <>
                <p className="text-sm text-muted-foreground">
                  {t('currentThresholdLevel', {
                    value: widgets.currentThreshold.minValue,
                    level: widgets.currentThreshold.level,
                  })}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t('currentRate')}: {formatNumber(widgets.currentThreshold.rate)} PLN
                </p>
                {settings.nightBonusEnabled && (
                  <p className="text-sm text-muted-foreground">
                    {t('nightBonusRate')}: {formatNumber(settings.nightBonusRate)} PLN
                  </p>
                )}
                {settings.housingBonusEnabled && (
                  <p className="text-sm text-muted-foreground">
                    {t('housingBonusAmount')}: {formatNumber(settings.housingBonusAmount)} PLN
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
                  {t('pointsBuffer')}: {formatNumber(widgets.pointsBuffer)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t('pointsBufferPerHour')}:{' '}
                  {formatNumber(widgets.pointsBufferPerHour)}
                </p>
                {restable && (
                  <p className="text-sm text-muted-foreground">
                    {t('pointsBufferHours')}: {restable.hours}{' '}
                    {tCommon('hours')} {restable.minutes} {tCommon('minutes')}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              {t('remainingWorkingDays')}: {remainingWorkingDays}
            </p>
            {widgets.avgDailyHours !== null && (
              <p className="text-sm text-muted-foreground">
                {t('avgDailyHours')}: {formatHours(widgets.avgDailyHours)}
              </p>
            )}
            {push.achievable && (
              <>
                <p className="text-sm text-muted-foreground">
                  {t('pushToNextRateDetailed', {
                    rate: formatNumber(push.requiredRatePerHour),
                  })}
                </p>
                <p className="text-sm text-muted-foreground">
                  {t('pushToNextPointsDetailed', {
                    points: formatNumber(push.totalPointsNeeded),
                  })}
                </p>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
