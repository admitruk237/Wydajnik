'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatHours, formatNumber, splitHoursMinutes } from '@/lib/format';
import { calculateStayOnThreshold } from '@/lib/projection';
import type { WidgetData } from '@/lib/types';

interface ThresholdWidgetProps {
  widgets: WidgetData;
}

export function ThresholdWidget({ widgets }: ThresholdWidgetProps) {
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

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {t('currentThreshold')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {widgets.currentThreshold ? (
          <>
            <p className="text-2xl font-bold">
              {t('currentThresholdLevel', {
                value: widgets.currentThreshold.minValue,
                level: widgets.currentThreshold.level,
              })}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('currentRate')}: {formatNumber(widgets.currentThreshold.rate)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('exactProductivity')}: {formatNumber(widgets.productivity)}
            </p>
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
        ) : (
          <p className="text-2xl font-bold">{t('noThreshold')}</p>
        )}
        {widgets.avgDailyHours !== null && (
          <p className="text-sm text-muted-foreground">
            {t('avgDailyHours')}: {formatHours(widgets.avgDailyHours)}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
