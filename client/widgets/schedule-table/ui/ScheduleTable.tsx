'use client';

import { memo } from 'react';
import { useTranslations } from 'next-intl';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import type { DailyEntryRow, MonthResponse } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import { useScheduleTable } from '../model/useScheduleTable';
import { ScheduleMonthGrid } from './ScheduleMonthGrid';
import { SettlementPeriodBlock } from './SettlementPeriodBlock';

const NO_ENTRIES: DailyEntryRow[] = [];

interface Props {
  month: string;
  data: MonthResponse | null;
  settings: UserSettings | null;
  onSetupSchedule: () => void;
}

export const ScheduleTable = memo(function ScheduleTable({
  month,
  data,
  settings,
  onSetupSchedule,
}: Props) {
  const t = useTranslations('schedule');
  const { columns, hasSchedule, hasLeave, isFetchingSchedule } = useScheduleTable(month, data?.days ?? NO_ENTRIES);
  const settlementPeriod =
    settings?.employmentType === 'umowa_o_prace' ? (data?.monthly.settlementPeriod ?? null) : null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base sm:text-lg">{t('tableTitle')}</CardTitle>
        <Button variant="outline" size="sm" onClick={onSetupSchedule}>
          <CalendarDays className="h-4 w-4" />
          {hasSchedule ? t('editButton') : t('setupButton')}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        {isFetchingSchedule ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <>
            {!hasSchedule && <p className="text-sm text-muted-foreground">{t('emptyState')}</p>}
            <ScheduleMonthGrid columns={columns} />
            <p className="text-xs text-muted-foreground">{t('gridLegend')}</p>
            {hasLeave && <p className="text-xs text-muted-foreground">{t('gridLeaveLegend')}</p>}
          </>
        )}
        {settlementPeriod && <SettlementPeriodBlock period={settlementPeriod} />}
      </CardContent>
    </Card>
  );
});
