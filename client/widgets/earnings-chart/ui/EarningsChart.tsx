'use client';

import { memo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import type { DailyEntryRow } from '@/entities/entry';
import { formatAxisDate, formatShortDateFromTs } from '@/shared/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/shared/ui/chart';
import { useEarningsChart } from '../model/useEarningsChart';

const CHART_MARGIN = { top: 8, right: 12, left: 12, bottom: 0 };
const TICK_MARGIN = { MOBILE: 4, DESKTOP: 8 };
const FILL_OPACITY = 0.12;
const STROKE_WIDTH = 2;
const DOT_RADIUS = 3;
const ACTIVE_DOT = { r: 5 };

const SERIES = [
  {
    key: 'hours',
    labelKey: 'chartHours',
    color: 'var(--chart-2)',
    indicatorClassName: 'bg-chart-2',
    axisSide: 'right',
    axisWidth: 24,
  },
  {
    key: 'earnings',
    labelKey: 'chartEarnings',
    color: 'var(--chart-1)',
    indicatorClassName: 'bg-chart-1',
    axisSide: 'left',
    axisWidth: 36,
  },
] as const;

interface Props {
  days: DailyEntryRow[];
}

export const EarningsChart = memo(function EarningsChart({ days }: Props) {
  const t = useTranslations('dashboard');
  const locale = useLocale();
  const { chartRef, points, domain, ticks, isMobile } = useEarningsChart(days);
  const series = SERIES.map(({ key, labelKey, indicatorClassName }) => ({
    key,
    label: t(labelKey),
    indicatorClassName,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('chartTitle')}</CardTitle>
        <CardDescription>{t('chartDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="px-1 pt-3 sm:px-6 sm:pt-6">
        <ChartContainer
          ref={chartRef}
          className="aspect-auto h-[220px] w-full text-[10px] md:h-[300px] md:text-xs"
        >
          <AreaChart data={points} margin={CHART_MARGIN}>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              type="number"
              domain={domain}
              ticks={ticks}
              interval={0}
              tickLine={false}
              axisLine={false}
              tickMargin={isMobile ? TICK_MARGIN.MOBILE : TICK_MARGIN.DESKTOP}
              textAnchor="middle"
              tickFormatter={formatAxisDate}
            />
            {SERIES.map(({ key, axisSide, axisWidth }) => (
              <YAxis
                key={key}
                yAxisId={key}
                orientation={axisSide}
                tickLine={false}
                axisLine={false}
                width={axisWidth}
              />
            ))}
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  series={series}
                  formatLabel={(timestamp) => formatShortDateFromTs(timestamp, locale)}
                />
              }
            />
            {SERIES.map(({ key, color }) => (
              <Area
                key={key}
                yAxisId={key}
                dataKey={key}
                type="monotone"
                fill={color}
                fillOpacity={FILL_OPACITY}
                stroke={color}
                strokeWidth={STROKE_WIDTH}
                dot={{ r: DOT_RADIUS, fill: color, strokeWidth: 0 }}
                activeDot={ACTIVE_DOT}
              />
            ))}
            <ChartLegend content={<ChartLegendContent series={series} />} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
});
