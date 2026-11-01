import { useLocale, useTranslations } from 'next-intl';
import { cva } from 'class-variance-authority';
import { formatHours, formatWeekdayShort } from '@/shared/lib/format';
import type { ScheduleDayType } from '@/entities/schedule';
import { isLeaveDayType, type ScheduleColumn } from '../model/buildScheduleRows';
import { LEAVE_SHORT_LABEL_KEYS } from '../model/constants';

const gridCellVariants = cva('min-w-8 border border-border px-0.5 text-center align-middle text-xs', {
  variants: {
    dayType: {
      work: 'bg-card',
      off: 'bg-secondary',
      vacation: 'bg-rest/20',
      childcare: 'bg-night/15',
      sick: 'bg-destructive/10',
      none: 'bg-card',
    },
    tone: {
      plain: 'text-foreground',
      alert: 'font-semibold text-destructive',
    },
    height: {
      single: 'h-9',
      double: 'h-11 leading-tight',
    },
  },
  defaultVariants: { dayType: 'none', tone: 'plain', height: 'single' },
});

const headerCellVariants = cva('min-w-8 border border-border px-0.5 py-1 text-center text-xs font-medium', {
  variants: {
    dayType: {
      work: 'bg-card text-foreground',
      off: 'bg-secondary text-foreground',
      vacation: 'bg-rest/20 text-foreground',
      childcare: 'bg-night/15 text-foreground',
      sick: 'bg-destructive/10 text-foreground',
      none: 'bg-card text-muted-foreground',
    },
  },
  defaultVariants: { dayType: 'none' },
});

const rowLabelClass =
  'sticky left-0 z-10 whitespace-nowrap border border-border bg-card px-2 text-left text-xs font-medium text-muted-foreground';

function cellDayType(dayType: ScheduleDayType | null): ScheduleDayType | 'none' {
  return dayType ?? 'none';
}

interface Props {
  columns: ScheduleColumn[];
}

export function ScheduleMonthGrid({ columns }: Props) {
  const t = useTranslations('schedule');
  const locale = useLocale();

  return (
    <div className="w-full overflow-x-auto rounded-md">
      <table className="w-full border-collapse tabular-nums">
        <thead>
          <tr>
            <th className={rowLabelClass} />
            {columns.map((column) => (
              <th key={column.date} className={headerCellVariants({ dayType: cellDayType(column.dayType) })}>
                <span className="block font-normal uppercase">
                  {formatWeekdayShort(column.mondayFirstWeekday, locale)}
                </span>
                <span className="block">{column.dayOfMonth}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className={rowLabelClass}>
              {t('gridPlanned')}
            </th>
            {columns.map((column) => (
              <td
                key={column.date}
                className={gridCellVariants({ dayType: cellDayType(column.dayType), height: 'double' })}
              >
                {isLeaveDayType(column.dayType) && (
                  <>
                    <span className="block font-medium">
                      {t(LEAVE_SHORT_LABEL_KEYS[column.dayType])}
                    </span>
                    {column.leaveHours !== null && (
                      <span className="block">{column.leaveHours}</span>
                    )}
                  </>
                )}
                {column.plannedStart !== null && (
                  <>
                    <span className="block">{column.plannedStart}</span>
                    <span className="block">{column.plannedEnd}</span>
                  </>
                )}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className={rowLabelClass}>
              {t('gridActual')}
            </th>
            {columns.map((column) => (
              <td
                key={column.date}
                className={gridCellVariants({
                  dayType: cellDayType(column.dayType),
                  tone: column.isDayOffWork ? 'alert' : 'plain',
                })}
              >
                {column.hoursWorked !== null && formatHours(column.hoursWorked)}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className={rowLabelClass}>
              {t('gridOvertime')}
            </th>
            {columns.map((column) => (
              <td
                key={column.date}
                className={gridCellVariants({
                  dayType: cellDayType(column.dayType),
                  tone: column.overtimeHours > 0 ? 'alert' : 'plain',
                })}
              >
                {column.overtimeHours > 0 && `+${formatHours(column.overtimeHours)}`}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
