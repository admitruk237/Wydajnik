import { useTranslations } from 'next-intl';
import { cva } from 'class-variance-authority';

const swatchVariants = cva('size-4 shrink-0 rounded-sm', {
  variants: {
    kind: {
      planned: 'bg-primary',
      fromEntry: 'bg-primary/55',
      off: 'bg-secondary',
      dayOffWork: 'border-2 border-destructive bg-card',
    },
  },
});

const LEGEND_ITEMS = [
  { kind: 'planned', labelKey: 'legendPlanned' },
  { kind: 'fromEntry', labelKey: 'legendFromEntry' },
  { kind: 'off', labelKey: 'legendOff' },
  { kind: 'dayOffWork', labelKey: 'legendDayOffWork' },
] as const;

export function ScheduleLegend() {
  const t = useTranslations('schedule');

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-muted-foreground">
      {LEGEND_ITEMS.map((item) => (
        <li key={item.kind} className="flex items-center gap-2">
          <span aria-hidden className={swatchVariants({ kind: item.kind })} />
          {t(item.labelKey)}
        </li>
      ))}
    </ul>
  );
}
