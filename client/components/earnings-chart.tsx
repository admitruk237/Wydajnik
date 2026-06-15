'use client';

import { useTranslations } from 'next-intl';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DailyEntryRow } from '@/lib/types';

interface EarningsChartProps {
  days: DailyEntryRow[];
}

export function EarningsChart({ days }: EarningsChartProps) {
  const t = useTranslations('dashboard');

  const chartConfig: ChartConfig = {
    earnings: {
      label: t('chartEarnings'),
      color: 'hsl(var(--primary))',
    },
    hours: {
      label: t('chartHours'),
      color: 'hsl(var(--muted-foreground))',
    },
  };

  const data = days.map((day) => ({
    date: day.date.slice(5), // MM-DD
    earnings: day.result.total,
    hours: day.hoursWorked,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('chartTitle')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <ComposedChart data={data}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
              yAxisId="earnings"
              orientation="left"
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <YAxis
              yAxisId="hours"
              orientation="right"
              tickLine={false}
              axisLine={false}
              width={32}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar
              yAxisId="earnings"
              dataKey="earnings"
              fill="var(--color-earnings)"
              radius={4}
            />
            <Line
              yAxisId="hours"
              dataKey="hours"
              type="monotone"
              stroke="var(--color-hours)"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
