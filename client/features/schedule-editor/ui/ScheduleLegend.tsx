import { useTranslations } from 'next-intl';
import { cva } from 'class-variance-authority';

const swatchVariants = cva('size-4 rounded-sm border', {
  variants: {
    kind: {
      work: 'border-transparent bg-primary',
      off: 'border-transparent bg-secondary',
      vacation: 'border-transparent bg-rest',
      childcare: 'border-transparent bg-night',
      sick: 'border-destructive bg-card',
      empty: 'border-border bg-card',
    },
  },
});

const BASE_LEGEND_ITEMS = [
  { kind: 'work', labelKey: 'legendWork' },
  { kind: 'off', labelKey: 'legendOff' },
] as const;

const LEAVE_LEGEND_ITEMS = [
  { kind: 'vacation', labelKey: 'legendVacation' },
  { kind: 'childcare', labelKey: 'legendChildcare' },
  { kind: 'sick', labelKey: 'legendSick' },
] as const;

const EMPTY_LEGEND_ITEM = { kind: 'empty', labelKey: 'legendEmpty' } as const;

interface Props {
  showLeave: boolean;
}

export function ScheduleLegend({ showLeave }: Props) {
  const t = useTranslations('schedule');
  const items = [
    ...BASE_LEGEND_ITEMS,
    ...(showLeave ? LEAVE_LEGEND_ITEMS : []),
    EMPTY_LEGEND_ITEM,
  ];

  return (
    <ul className="flex flex-wrap gap-4 text-xs text-muted-foreground">
      {items.map((item) => (
        <li key={item.kind} className="flex items-center gap-1.5">
          <span aria-hidden className={swatchVariants({ kind: item.kind })} />
          {t(item.labelKey)}
        </li>
      ))}
    </ul>
  );
}
