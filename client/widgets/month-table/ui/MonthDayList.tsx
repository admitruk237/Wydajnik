import { memo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { formatShortDate } from '@/shared/lib/format';
import type { DailyEntryRow, MonthlySummary } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import { dayFigures, monthFigures } from '../model/rowFigures';
import { MonthDayMetrics } from './MonthDayMetrics';

interface Props {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
  settings: UserSettings;
  onEdit: (date: string) => void;
  onDelete: (id: string) => void;
}

export const MonthDayList = memo(function MonthDayList({
  days,
  monthly,
  settings,
  onEdit,
  onDelete,
}: Props) {
  const t = useTranslations('dashboard');
  const tLog = useTranslations('log');
  const locale = useLocale();

  return (
    <div>
      <ul className="divide-y">
        {days.map((day) => (
          <li key={day.id} className="space-y-2 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 font-medium">
                {day.startTime === null ? t('summaryLabel') : formatShortDate(day.date, locale)}
                {day.isDayOffWork && <Badge variant="destructive">{t('dayOffBadge')}</Badge>}
              </span>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('editEntry')}
                  onClick={() => onEdit(day.date)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive"
                  aria-label={tLog('deleteButton')}
                  onClick={() => onDelete(day.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
            <MonthDayMetrics figures={dayFigures(day)} settings={settings} />
          </li>
        ))}
      </ul>
      <section className="space-y-2 border-t-2 border-foreground/30 bg-secondary px-3 py-3">
        <h3 className="font-semibold">{t('total')}</h3>
        <MonthDayMetrics figures={monthFigures(monthly)} settings={settings} />
      </section>
    </div>
  );
});
