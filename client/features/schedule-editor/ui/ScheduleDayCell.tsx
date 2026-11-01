import { memo, type MouseEvent, type PointerEvent } from 'react';
import { cva } from 'class-variance-authority';
import type { ScheduleDayType } from '@/entities/schedule';

const dayCellVariants = cva(
  'flex aspect-square touch-none select-none items-center justify-center rounded-md border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  {
    variants: {
      dayType: {
        empty: 'border-border bg-card text-foreground hover:bg-muted',
        work: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/90',
        off: 'border-transparent bg-secondary text-muted-foreground hover:bg-secondary/70',
        vacation: 'border-transparent bg-rest text-rest-foreground hover:bg-rest/90',
        childcare: 'border-transparent bg-night text-night-foreground hover:bg-night/90',
        sick: 'border-destructive bg-card text-destructive hover:bg-destructive/10',
      },
      isSelected: {
        true: 'ring-2 ring-ring ring-offset-2 ring-offset-background',
        false: '',
      },
    },
    defaultVariants: { dayType: 'empty', isSelected: false },
  }
);

interface Props {
  date: string;
  dayType: ScheduleDayType | null;
  isSelected: boolean;
  onStrokeStart: (date: string) => void;
  onStrokeEnter: (date: string) => void;
  onKeyboardActivate: (date: string) => void;
}

export const ScheduleDayCell = memo(function ScheduleDayCell({
  date,
  dayType,
  isSelected,
  onStrokeStart,
  onStrokeEnter,
  onKeyboardActivate,
}: Props) {
  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onStrokeStart(date);
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) onKeyboardActivate(date);
  }

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      className={dayCellVariants({ dayType: dayType ?? 'empty', isSelected })}
      onPointerDown={handlePointerDown}
      onPointerEnter={() => onStrokeEnter(date)}
      onClick={handleClick}
    >
      {Number(date.slice(-2))}
    </button>
  );
});
