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
import { formatAxisDate, formatShortDate } from '@/shared/lib/format';
import type { DailyEntryRow } from '@/entities/entry';
import { computeEvenTickIndices, computeMaxTicksForWidth, measureTextWidthPx } from '../model/ticks';

interface Props {
  days: DailyEntryRow[];
}

const MOBILE_BREAKPOINT_PX = 640;
const MOBILE_TICK_FONT_PX = 10;
const DESKTOP_TICK_FONT_PX = 12;
const EARNINGS_AXIS_WIDTH = 36;
const HOURS_AXIS_WIDTH = 24;
const CHART_MARGIN_PX = 16; // recharts' own default chart margins (left+right)
const TICK_LABEL_PADDING_PX = 10; // minimum breathing room between adjacent tick labels
const WIDEST_AXIS_LABEL = '88.88'; // conservative width probe for the DD.MM tick format
const FALLBACK_MAX_TICKS = 6;

export function EarningsChart({ days }: Props) {
  const t = useTranslations('dashboard');
  const locale = useLocale();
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

  const isMobile = chartWidth > 0 && chartWidth < MOBILE_BREAKPOINT_PX;
  const tickFontPx = isMobile ? MOBILE_TICK_FONT_PX : DESKTOP_TICK_FONT_PX;

  const maxTicks = useMemo(() => {
    if (chartWidth <= 0) return FALLBACK_MAX_TICKS;
    const plotWidth =
      chartWidth - EARNINGS_AXIS_WIDTH - HOURS_AXIS_WIDTH - CHART_MARGIN_PX;
    const labelWidth = measureTextWidthPx(WIDEST_AXIS_LABEL, tickFontPx);
    return computeMaxTicksForWidth(plotWidth, labelWidth, TICK_LABEL_PADDING_PX);
  }, [chartWidth, tickFontPx]);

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
    date: day.date,
    earnings: day.result.total,
    hours: day.hoursWorked,
  }));

  const tickIndices = computeEvenTickIndices(data.length, maxTicks);
  const ticks = tickIndices.map((i) => data[i]?.date).filter((d): d is string => Boolean(d));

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
          className="aspect-auto h-[220px] w-full text-[10px] sm:h-[300px] sm:text-xs"
        >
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
              ticks={ticks}
              interval={0}
              tickLine={false}
              axisLine={false}
              tickMargin={isMobile ? 4 : 8}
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
              content={<ChartTooltipContent indicator="dot" labelFormatter={(value: string) => formatShortDate(value, locale)} />}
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
