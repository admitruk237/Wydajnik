import { cva } from 'class-variance-authority';
import { wrapShiftLabel } from '@/entities/schedule';
import type { ScheduleCell } from '../model/buildScheduleCalendar';

const dayCellVariants = cva(
  'flex min-h-12 min-w-0 flex-col items-center justify-start gap-0.5 rounded-md border px-0.5 py-1 text-center',
  {
    variants: {
      kind: {
        work: 'border-transparent bg-primary text-primary-foreground',
        off: 'border-transparent bg-secondary text-muted-foreground',
        none: 'border-border bg-card text-foreground',
      },
      isFromEntry: {
        true: 'bg-primary/55',
        false: '',
      },
      isDayOffWork: {
        true: 'ring-2 ring-destructive ring-inset',
        false: '',
      },
    },
    defaultVariants: { kind: 'none', isFromEntry: false, isDayOffWork: false },
  },
);

interface Props {
  cell: ScheduleCell;
}

export function ScheduleDayView({ cell }: Props) {
  return (
    <div
      className={dayCellVariants({
        kind: cell.kind,
        isFromEntry: cell.kind === 'work' && cell.isFromEntry,
        isDayOffWork: cell.isDayOffWork,
      })}
    >
      <span className="text-xs font-semibold leading-none">{cell.dayOfMonth}</span>
      {cell.shiftLabel && (
        <span className="w-full break-words text-[0.625rem] leading-tight tabular-nums">
          {cell.shiftLabel}
        </span>
      )}
    </div>
  );
}
