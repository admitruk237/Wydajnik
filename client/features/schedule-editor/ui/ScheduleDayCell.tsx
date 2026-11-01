import { memo, type MouseEvent, type PointerEvent } from 'react';
import { cva } from 'class-variance-authority';
import { wrapShiftLabel } from '@/entities/schedule';
import type { ScheduleDayCellKind } from '../model/dayCellView';

const dayCellVariants = cva(
  'flex min-h-12 min-w-0 touch-none select-none flex-col items-center justify-start gap-0.5 rounded-md border px-0.5 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
  {
    variants: {
      kind: {
        empty: 'border-border bg-card text-foreground hover:bg-muted',
        work: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/90',
        off: 'border-transparent bg-secondary text-muted-foreground hover:bg-secondary/70',
        leave: 'cursor-not-allowed border-dashed border-border bg-card text-muted-foreground',
      },
    },
    defaultVariants: { kind: 'empty' },
  },
);

interface Props {
  date: string;
  kind: ScheduleDayCellKind;
  label: string | null;
  onStrokeStart: (date: string) => void;
  onStrokeEnter: (date: string) => void;
  onKeyboardActivate: (date: string) => void;
}

export const ScheduleDayCell = memo(function ScheduleDayCell({
  date,
  kind,
  label,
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
      aria-disabled={kind === 'leave'}
      className={dayCellVariants({ kind })}
      onPointerDown={handlePointerDown}
      onPointerEnter={() => onStrokeEnter(date)}
      onClick={handleClick}
    >
      <span className="text-xs font-semibold leading-none">{Number(date.slice(-2))}</span>
      {label && (
        <span className="w-full break-words text-[0.625rem] leading-tight tabular-nums">
          {wrapShiftLabel(label)}
        </span>
      )}
    </button>
  );
});
