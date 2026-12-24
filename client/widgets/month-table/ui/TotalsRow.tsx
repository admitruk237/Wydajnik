'use client';

import { useTranslations } from 'next-intl';
import { TableCell, TableRow } from '@/shared/ui/table';
import type { MonthlySummary } from '@/entities/entry';
import type { UserSettings } from '@/entities/settings';
import { monthFigures } from '../model/rowFigures';
import { RowCells } from './RowCells';

interface Props {
  monthly: MonthlySummary;
  settings: UserSettings;
  showManagerialHours: boolean;
}

export function TotalsRow({ monthly, settings, showManagerialHours }: Props) {
  const t = useTranslations('dashboard');

  return (
    <TableRow className="border-t-2 border-foreground/30 bg-secondary font-semibold hover:bg-secondary">
      <TableCell>{t('total')}</TableCell>
      <RowCells
        figures={monthFigures(monthly)}
        settings={settings}
        showManagerialHours={showManagerialHours}
        animateTotal
      />
      <TableCell aria-hidden />
    </TableRow>
  );
}
