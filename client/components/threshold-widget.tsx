'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatHours } from '@/lib/format';
import type { WidgetData } from '@/lib/types';

interface ThresholdWidgetProps {
  widgets: WidgetData;
}

export function ThresholdWidget({ widgets }: ThresholdWidgetProps) {
  const t = useTranslations('dashboard');

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {t('currentThreshold')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {widgets.currentThreshold ? (
          <p className="text-2xl font-bold">
            {t('currentThresholdLevel', {
              value: widgets.currentThreshold.minValue,
              level: widgets.currentThreshold.level,
            })}
          </p>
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
