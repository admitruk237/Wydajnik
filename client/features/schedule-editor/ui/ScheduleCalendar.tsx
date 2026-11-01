import { useLocale } from 'next-intl';
import { formatWeekdayShort } from '@/shared/lib/format';
import type { ScheduleDraft } from '../model/scheduleDraft';
import { WEEKDAY_INDEXES } from '../model/constants';
import { ScheduleDayCell } from './ScheduleDayCell';

interface Props {
  grid: (string | null)[];
  draft: ScheduleDraft;
  selectedDate: string | null;
  onStrokeStart: (date: string) => void;
  onStrokeEnter: (date: string) => void;
  onKeyboardActivate: (date: string) => void;
}

export function ScheduleCalendar({
  grid,
  draft,
  selectedDate,
  onStrokeStart,
  onStrokeEnter,
  onKeyboardActivate,
}: Props) {
  const locale = useLocale();

  return (
    <div className="grid grid-cols-7 gap-1 sm:gap-2">
      {WEEKDAY_INDEXES.map((index) => (
        <span key={index} className="text-center text-xs text-muted-foreground">
          {formatWeekdayShort(index, locale)}
        </span>
      ))}
      {grid.map((date, index) =>
        date === null ? (
          <span key={`blank-${index}`} aria-hidden />
        ) : (
          <ScheduleDayCell
            key={date}
            date={date}
            dayType={draft[date]?.dayType ?? null}
            isSelected={date === selectedDate}
            onStrokeStart={onStrokeStart}
            onStrokeEnter={onStrokeEnter}
            onKeyboardActivate={onKeyboardActivate}
          />
        )
      )}
    </div>
  );
}
