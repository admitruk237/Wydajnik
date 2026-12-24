import { memo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { formatShortDate } from '@/shared/lib/format';
import type { DailyEntryRow, MonthlySummary } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import { dayFigures } from '../model/rowFigures';
import { RowCells } from './RowCells';
import { TotalsRow } from './TotalsRow';

interface Props {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
  settings: UserSettings;
  onEdit: (date: string) => void;
  onDelete: (id: string) => void;
}

export const MonthEntriesTable = memo(function MonthEntriesTable({
  days,
  monthly,
  settings,
  onEdit,
  onDelete,
}: Props) {
  const t = useTranslations('dashboard');
  const tLog = useTranslations('log');
  const locale = useLocale();
  const showManagerialHours = monthly.totalManagerialHours > 0;
  const isContractType = settings.employmentType === 'umowa_o_prace';

  return (
    <Table className="whitespace-nowrap">
      <TableHeader>
        <TableRow className="bg-muted hover:bg-muted">
          <TableHead>{t('tableDate')}</TableHead>
          <TableHead>{t('tablePoints')}</TableHead>
          <TableHead>{t('tableProductivity')}</TableHead>
          <TableHead>{t('tableThreshold')}</TableHead>
          <TableHead>{t('tableHours')}</TableHead>
          {showManagerialHours && <TableHead>{t('tableManagerialHours')}</TableHead>}
          {(isContractType || settings.nightBonusEnabled) && (
            <TableHead>{t('tableNightHours')}</TableHead>
          )}
          {!isContractType && settings.housingBonusEnabled && (
            <TableHead>{t('tableHousing')}</TableHead>
          )}
          {isContractType && (
            <>
              <TableHead>{t('tableOvertimeDay')}</TableHead>
              <TableHead>{t('tableOvertimeNight')}</TableHead>
              <TableHead>{t('tableAkord')}</TableHead>
            </>
          )}
          <TableHead>{t('tableEarnings')}</TableHead>
          <TableHead className="sr-only">{t('editEntry')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {days.map((day) => (
          <TableRow key={day.id}>
            <TableCell>
              <span className="inline-flex items-center gap-2">
                {day.startTime === null ? t('summaryLabel') : formatShortDate(day.date, locale)}
                {day.isDayOffWork && <Badge variant="destructive">{t('dayOffBadge')}</Badge>}
              </span>
            </TableCell>
            <RowCells
              figures={dayFigures(day)}
              settings={settings}
              showManagerialHours={showManagerialHours}
            />
            <TableCell className="text-right">
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => onEdit(day.date)}>
                  {t('editEntry')}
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
            </TableCell>
          </TableRow>
        ))}
        <TotalsRow
          monthly={monthly}
          settings={settings}
          showManagerialHours={showManagerialHours}
        />
      </TableBody>
    </Table>
  );
});
