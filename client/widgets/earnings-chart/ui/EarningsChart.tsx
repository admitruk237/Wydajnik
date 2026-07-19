'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/shared/ui/chart';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/ui/card';
import { dateStrToTs, formatAxisDate, formatShortDateFromTs } from '@/shared/lib/format';
import { useIsMobile } from '@/shared/hooks/useIsMobile';
import type { DailyEntryRow } from '@/entities/entry';
import { getOptimalTicks } from '../model/ticks';

interface Props {
  days: DailyEntryRow[];
}

const EARNINGS_AXIS_WIDTH = 36;
const HOURS_AXIS_WIDTH = 24;

export function EarningsChart({ days }: Props) {
  const t = useTranslations('dashboard');
  const locale = useLocale();
  const { isMobile, isSmallMobile } = useIsMobile();
  const chartRef = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState(0);

  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setChartWidth(width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const chartConfig = useMemo<ChartConfig>(
    () => ({
      earnings: {
        label: t('chartEarnings'),
        color: 'var(--chart-1)',
      },
      hours: {
        label: t('chartHours'),
        color: 'var(--chart-2)',
      },
    }),
    [t],
  );

  const data = useMemo(
    () =>
      days
        .map((day) => ({
          date: dateStrToTs(day.date),
          earnings: day.result.total,
          hours: day.hoursWorked,
        }))
        // A malformed day.date would silently turn into a NaN timestamp
        // here; keeping it in the dataset would poison dataMin/dataMax and
        // the tick domain for every point, not just this one. Drop it at
        // the source instead of only guarding it at format time.
        .filter((point) => Number.isFinite(point.date)),
    [days],
  );

  const dataMin = data[0]?.date ?? Date.now();
  const dataMax = data[data.length - 1]?.date ?? Date.now();

  const ticks = useMemo(
    () => getOptimalTicks(chartWidth, dataMin, dataMax, data.length, isMobile, isSmallMobile),
    [chartWidth, dataMin, dataMax, data.length, isMobile, isSmallMobile],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('chartTitle')}</CardTitle>
        <CardDescription>{t('chartDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="px-1 pt-3 sm:px-6 sm:pt-6">
        <ChartContainer
          ref={chartRef}
          config={chartConfig}
          className="aspect-auto h-[220px] w-full text-[10px] md:h-[300px] md:text-xs"
        >
          <AreaChart data={data} margin={{ top: 8, right: 12, left: 12, bottom: 0 }}>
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
              type="number"
              domain={[dataMin, dataMax]}
              ticks={ticks}
              interval={0}
              tickLine={false}
              axisLine={false}
              tickMargin={isMobile ? 4 : 8}
              textAnchor="middle"
              tickFormatter={formatAxisDate}
            />
            <YAxis
              yAxisId="earnings"
              orientation="left"
              tickLine={false}
              axisLine={false}
              width={EARNINGS_AXIS_WIDTH}
            />
            <YAxis
              yAxisId="hours"
              orientation="right"
              tickLine={false}
              axisLine={false}
              width={HOURS_AXIS_WIDTH}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  indicator="dot"
                  labelFormatter={(value: number) => formatShortDateFromTs(value, locale)}
                />
              }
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
