'use client';

import type { CSSProperties } from 'react';
import { useTranslations } from 'next-intl';
import { Gauge, TrendingUp, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/shared/ui/card';
import { formatNumber } from '@/shared/lib/format';
import {
  MOCK_PREVIEW_PRODUCTIVITY,
  MOCK_PREVIEW_PROGRESS_PERCENT,
  MOCK_PREVIEW_REMAINING_DAYS,
  MOCK_PREVIEW_POINTS_BUFFER,
} from '../model/constants';

export function DashboardPreview() {
  const t = useTranslations('landing');
  const tDashboard = useTranslations('dashboard');

  return (
    <div className="relative mx-auto max-w-md py-6 sm:py-10 lg:mx-0">
      <Card className="animate-float overflow-hidden shadow-qf">
        <div className="flex items-center gap-1.5 border-b bg-muted/40 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-destructive/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
          <span className="h-2.5 w-2.5 rounded-full bg-success/70" />
        </div>

        <CardContent className="space-y-4 pt-4 sm:pt-4">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {tDashboard('exactProductivity')}
            </span>
          </div>
          <p className="text-4xl font-bold text-success">
            {formatNumber(MOCK_PREVIEW_PRODUCTIVITY)}
          </p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full w-[var(--progress)] rounded-full bg-qf-primary"
              style={{ '--progress': `${MOCK_PREVIEW_PROGRESS_PERCENT}%` } as CSSProperties}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 border-t pt-4">
            <div className="rounded-md bg-muted/40 p-2">
              <p className="text-[10px] text-muted-foreground">
                {tDashboard('remainingWorkingDays')}
              </p>
              <p className="text-sm font-medium">{MOCK_PREVIEW_REMAINING_DAYS}</p>
            </div>
            <div className="rounded-md bg-muted/40 p-2">
              <p className="text-[10px] text-muted-foreground">{tDashboard('pointsBuffer')}</p>
              <p className="text-sm font-medium">{formatNumber(MOCK_PREVIEW_POINTS_BUFFER)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="absolute -top-4 -right-4 animate-float-delayed rounded-lg border bg-card px-3 py-2 shadow-qf sm:-right-8">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-qf-primary" />
          <span className="text-xs font-medium">{t('heroPreviewThreshold')}</span>
        </div>
      </div>

      <div className="absolute -bottom-4 -left-4 animate-float-slow rounded-lg border bg-card px-3 py-2 shadow-qf sm:-left-8">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-success" />
          <span className="text-xs font-medium">{t('heroPreviewGrowth')}</span>
        </div>
      </div>
    </div>
  );
}
