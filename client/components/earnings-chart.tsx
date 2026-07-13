'use client';

import { useTranslations } from 'next-intl';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { DailyEntryRow } from '@/lib/types';

interface EarningsChartProps {
  days: DailyEntryRow[];
}

export function EarningsChart({ days }: EarningsChartProps) {
  const t = useTranslations('dashboard');

  const chartConfig: ChartConfig = {
    earnings: {
      label: t('chartEarnings'),
      color: 'var(--chart-1)',
    },
    hours: {
      label: t('chartHours'),
      color: 'var(--chart-2)',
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
        <CardDescription>{t('chartDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer config={chartConfig} className="aspect-auto h-[300px] w-full">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="fillEarnings" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-earnings)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-earnings)" stopOpacity={0.1} />
              </linearGradient>
              <linearGradient id="fillHours" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-hours)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-hours)" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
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
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <Area
              yAxisId="hours"
              dataKey="hours"
              type="monotone"
              fill="url(#fillHours)"
              stroke="var(--color-hours)"
              strokeWidth={2}
              dot={{ r: 3, fill: 'var(--color-hours)', strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
            <Area
              yAxisId="earnings"
              dataKey="earnings"
              type="monotone"
              fill="url(#fillEarnings)"
              stroke="var(--color-earnings)"
              strokeWidth={2}
              dot={{ r: 3, fill: 'var(--color-earnings)', strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
