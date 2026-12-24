'use client';

import type { ComponentProps, ReactElement } from 'react';
import { Legend, ResponsiveContainer, Tooltip } from 'recharts';
import { cn } from '@/shared/lib/cn';

interface ChartSeries {
  key: string;
  label: string;
  indicatorClassName: string;
}

interface ChartContainerProps extends Omit<ComponentProps<'div'>, 'children'> {
  children: ReactElement;
}

export function ChartContainer({ className, children, ...props }: ChartContainerProps) {
  return (
    <div
      className={cn(
        "flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-cartesian-grid_line[stroke='#ccc']]:stroke-border/50 [&_.recharts-dot[stroke='#fff']]:stroke-transparent [&_.recharts-layer]:outline-none [&_.recharts-surface]:outline-none",
        className
      )}
      {...props}
    >
      <ResponsiveContainer>{children}</ResponsiveContainer>
    </div>
  );
}

export const ChartTooltip = Tooltip;

export const ChartLegend = Legend;

interface ChartTooltipPoint {
  dataKey?: string | number;
  value?: string | number;
}

interface ChartTooltipContentProps {
  series: readonly ChartSeries[];
  formatLabel: (label: number) => string;
  active?: boolean;
  label?: number;
  payload?: ChartTooltipPoint[];
}

export function ChartTooltipContent({
  series,
  formatLabel,
  active = false,
  label,
  payload = [],
}: ChartTooltipContentProps) {
  if (!active || label === undefined || payload.length === 0) return null;

  return (
    <div className="grid min-w-[8rem] items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <p className="font-medium">{formatLabel(label)}</p>
      <ul className="grid gap-1.5">
        {series.map(({ key, label: seriesLabel, indicatorClassName }) => {
          const value = payload.find((point) => point.dataKey === key)?.value;
          return (
            <li key={key} className="flex items-center gap-2 leading-none">
              <span className={cn('size-2.5 shrink-0 rounded-[2px]', indicatorClassName)} />
              <span className="flex-1 text-muted-foreground">{seriesLabel}</span>
              {Boolean(value) && (
                <span className="font-mono font-medium tabular-nums">
                  {value?.toLocaleString()}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

interface ChartLegendContentProps {
  series: readonly ChartSeries[];
}

export function ChartLegendContent({ series }: ChartLegendContentProps) {
  return (
    <ul className="flex items-center justify-center gap-4 pt-3">
      {series.map(({ key, label, indicatorClassName }) => (
        <li key={key} className="flex items-center gap-1.5">
          <span className={cn('size-2 shrink-0 rounded-[2px]', indicatorClassName)} />
          {label}
        </li>
      ))}
    </ul>
  );
}
