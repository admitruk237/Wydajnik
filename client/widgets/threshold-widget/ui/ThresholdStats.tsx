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
        <div key={item.key} className="min-w-0 border-t py-3">
          <dt className="truncate text-xs text-muted-foreground">{item.label}</dt>
          <dd className="mt-0.5 text-base font-medium">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
