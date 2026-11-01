import { useLocale } from 'next-intl';
import { formatWeekdayShort } from '@/shared/lib/format';
import type { ScheduleCalendar } from '../model/buildScheduleCalendar';
import { WEEKDAY_INDEXES } from '@/shared/lib/calendar';
import { ScheduleDayView } from './ScheduleDayView';

interface Props {
  calendar: ScheduleCalendar;
}

export function ScheduleCalendarView({ calendar }: Props) {
  const locale = useLocale();

  return (
    <div className="grid grid-cols-7 gap-1">
      {WEEKDAY_INDEXES.map((weekday) => (
        <span key={weekday} className="pb-1 text-center text-xs text-muted-foreground">
          {formatWeekdayShort(weekday, locale)}
        </span>
      ))}
      {Array.from({ length: calendar.leadingBlanks }, (_, index) => (
        <span key={`blank-${index}`} aria-hidden />
      ))}
      {calendar.cells.map((cell) => (
        <ScheduleDayView key={cell.date} cell={cell} />
      ))}
    </div>
  );
}
