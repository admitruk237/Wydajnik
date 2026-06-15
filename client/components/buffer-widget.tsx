'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNumber } from '@/lib/format';
import type { WidgetData } from '@/lib/types';

interface BufferWidgetProps {
  widgets: WidgetData;
}

export function BufferWidget({ widgets }: BufferWidgetProps) {
  const t = useTranslations('dashboard');

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {t('pointsBuffer')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">{t('pointsBuffer')}</p>
            <p className="text-xl font-bold">
              {formatNumber(widgets.pointsBuffer)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {t('pointsBufferPerHour')}
            </p>
            <p className="text-xl font-bold">
              {formatNumber(widgets.pointsBufferPerHour)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t('pointsToNext')}</p>
            <p className="text-xl font-bold">
              {formatNumber(widgets.pointsToNext)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {t('estimatedUnitsToNext')}
            </p>
            <p className="text-xl font-bold">
              {formatNumber(widgets.estimatedUnitsToNext)}
            </p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{t('last7DaysNote')}</p>
      </CardContent>
    </Card>
  );
}
