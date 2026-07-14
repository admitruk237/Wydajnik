'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent } from '@/shared/ui/card';
import { cn } from '@/shared/lib/cn';
import { formatHours, formatNumber, splitHoursMinutes } from '@/shared/lib/format';
import {
  calculateStayOnThreshold,
  calculatePushToNext,
  getProductivityLevel,
  productivityLevelClass,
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
      <CardContent className="space-y-3 pt-4 sm:space-y-4 sm:pt-6">
        <p className="text-lg font-bold sm:text-2xl">
          {widgets.currentThreshold ? (
            <>
              {t('exactProductivity')}:{' '}
              <span className={cn(productivityLevelClass(getProductivityLevel(widgets.productivity)))}>
                {formatNumber(widgets.productivity)}
              </span>
            </>
          ) : (
            t('noThreshold')
          )}
        </p>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="space-y-0.5 sm:space-y-1">
            {widgets.currentThreshold && (
              <>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {t('currentThresholdLevel', {
                    value: widgets.currentThreshold.minValue,
                    level: widgets.currentThreshold.level,
                  })}
                </p>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {t('currentRate')}: {formatNumber(widgets.currentThreshold.rate)} PLN
                </p>
                {settings.nightBonusEnabled && (
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    {t('nightBonusRate')}: {formatNumber(settings.nightBonusRate)} PLN
                  </p>
                )}
                {settings.housingBonusEnabled && (
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    {t('housingBonusAmount')}: {formatNumber(settings.housingBonusAmount)} PLN
                  </p>
                )}
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {t('pointsBuffer')}: {formatNumber(widgets.pointsBuffer)}
                </p>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {t('pointsBufferPerHour')}:{' '}
                  {formatNumber(widgets.pointsBufferPerHour)}
                </p>
                {restable && (
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    {t('pointsBufferHours')}: {restable.hours}{' '}
                    {tCommon('hours')} {restable.minutes} {tCommon('minutes')}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="space-y-0.5 sm:space-y-1">
            <p className="text-xs text-muted-foreground sm:text-sm">
              {t('remainingWorkingDays')}: {remainingWorkingDays}
            </p>
            {widgets.avgDailyHours !== null && (
              <p className="text-xs text-muted-foreground sm:text-sm">
                {t('avgDailyHours')}: {formatHours(widgets.avgDailyHours)}
              </p>
            )}
            {push.achievable && (
              <>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  {t('pushToNextRateDetailed', {
                    rate: formatNumber(push.requiredRatePerHour),
                  })}
                </p>
                <p className="text-xs text-muted-foreground sm:text-sm">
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
