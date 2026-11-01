import { statsGridClass } from '../model/statsGrid';

export interface StatItem {
  key: string;
  label: string;
  value: string;
}

interface Props {
  items: StatItem[];
}

export function ThresholdStats({ items }: Props) {
  return (
    <dl className={`grid gap-x-6 ${statsGridClass(items.length)}`}>
      {items.map((item) => (
        <div key={item.key} className="flex min-w-0 flex-col justify-between border-t py-3">
          <dt className="text-xs leading-tight break-words text-muted-foreground">{item.label}</dt>
          <dd className="mt-0.5 text-base font-medium">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
