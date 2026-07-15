import type { LucideIcon } from 'lucide-react';

interface Props {
  icon: LucideIcon;
  label: string;
  value: string;
}

export function StatItem({ icon: Icon, label, value }: Props) {
  return (
    <div className="flex items-start gap-2 rounded-md bg-muted/40 p-2">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="truncate text-[10px] text-muted-foreground sm:text-xs">{label}</p>
        <p className="text-sm font-medium sm:text-base">{value}</p>
      </div>
    </div>
  );
}
