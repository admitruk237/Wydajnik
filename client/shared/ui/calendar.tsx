'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import type { Locale } from 'date-fns';
import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/lib/cn';

interface Props {
  selected: Date;
  onSelect: (date: Date) => void;
  locale: Locale;
  disabled?: (date: Date) => boolean;
  onDisabledSelect?: (date: Date) => void;
  maxDate?: Date;
}

export function Calendar({
  selected,
  onSelect,
  locale,
  disabled,
  onDisabledSelect,
  maxDate,
}: Props) {
  const t = useTranslations('common');
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(selected));

  const weekStartsOn = locale.options?.weekStartsOn ?? 1;
  const gridStart = startOfWeek(startOfMonth(visibleMonth), { weekStartsOn });
  const gridEnd = endOfWeek(endOfMonth(visibleMonth), { weekStartsOn });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });
  const weekdayLabels = eachDayOfInterval({
    start: gridStart,
    end: endOfWeek(gridStart, { weekStartsOn }),
  }).map((day) => format(day, 'EEEEEE', { locale }));

  const isNextMonthDisabled =
    maxDate !== undefined && startOfMonth(visibleMonth) >= startOfMonth(maxDate);

  return (
    <div className="w-fit space-y-3 p-3">
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label={t('previousMonth')}
          onClick={() => setVisibleMonth((month) => subMonths(month, 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm font-medium capitalize">
          {format(visibleMonth, 'LLLL yyyy', { locale })}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          aria-label={t('nextMonth')}
          disabled={isNextMonthDisabled}
          onClick={() => setVisibleMonth((month) => addMonths(month, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {weekdayLabels.map((label) => (
          <span
            key={label}
            className="flex h-9 w-9 items-center justify-center text-xs font-medium text-muted-foreground"
          >
            {label}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const outside = !isSameMonth(day, visibleMonth);
          const active = isSameDay(day, selected);
          const isDayDisabled = disabled?.(day) ?? false;
          return (
            <Button
              key={day.toISOString()}
              type="button"
              variant="ghost"
              size="icon"
              aria-disabled={isDayDisabled}
              className={cn(
                'h-9 w-9 rounded-md text-sm font-normal',
                outside && 'text-muted-foreground opacity-50',
                isToday(day) && !active && 'bg-accent text-accent-foreground',
                active &&
                  'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground',
                isDayDisabled &&
                  'cursor-not-allowed text-muted-foreground opacity-40 hover:bg-transparent'
              )}
              onClick={() => {
                if (isDayDisabled) {
                  onDisabledSelect?.(day);
                  return;
                }
                onSelect(day);
              }}
            >
              {format(day, 'd')}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
