import { useLocale, useTranslations } from 'next-intl';
import { formatWeekdayShort } from '@/shared/lib/format';
import type { ScheduleDraft } from '../model/scheduleDraft';
import { dayCellView } from '../model/dayCellView';
import { WEEKDAY_INDEXES } from '@/shared/lib/calendar';
import { ScheduleDayCell } from './ScheduleDayCell';

interface Props {
  grid: (string | null)[];
  draft: ScheduleDraft;
  onStrokeStart: (date: string) => void;
  onStrokeEnter: (date: string) => void;
  onKeyboardActivate: (date: string) => void;
}

export function ScheduleCalendar({
  grid,
  draft,
  onStrokeStart,
  onStrokeEnter,
  onKeyboardActivate,
}: Props) {
  const locale = useLocale();
  const t = useTranslations('schedule');

  return (
    <div className="grid grid-cols-7 gap-1">
      {WEEKDAY_INDEXES.map((index) => (
        <span key={index} className="text-center text-xs text-muted-foreground">
          {formatWeekdayShort(index, locale)}
        </span>
      ))}
      {grid.map((date, index) => {
        if (date === null) return <span key={`blank-${index}`} aria-hidden />;
        const view = dayCellView(draft[date]);
        return (
          <ScheduleDayCell
            key={date}
            date={date}
            kind={view.kind}
            label={view.kind === 'leave' ? t('leaveMarker') : view.shiftLabel}
            onStrokeStart={onStrokeStart}
            onStrokeEnter={onStrokeEnter}
            onKeyboardActivate={onKeyboardActivate}
          />
        );
      })}
    </div>
  );
}
