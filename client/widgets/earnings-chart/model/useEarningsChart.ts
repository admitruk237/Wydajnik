import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { DailyEntryRow } from '@/entities/entry';
import { useIsMobile } from '@/shared/hooks/useIsMobile';
import { dateStrToTs } from '@/shared/lib/format';
import { getOptimalTicks } from './ticks';

interface ChartPoint {
  date: number;
  earnings: number;
  hours: number;
}

interface UseEarningsChartResult {
  chartRef: RefObject<HTMLDivElement | null>;
  points: ChartPoint[];
  domain: [number, number];
  ticks: number[];
  isMobile: boolean;
}

function toChartPoints(days: DailyEntryRow[]): ChartPoint[] {
  return days
    .map((day) => ({
      date: dateStrToTs(day.date),
      earnings: day.result.total,
      hours: day.hoursWorked,
    }))
    .filter((point) => Number.isFinite(point.date));
}

export function useEarningsChart(days: DailyEntryRow[]): UseEarningsChartResult {
  const { isMobile, isSmallMobile } = useIsMobile();
  const chartRef = useRef<HTMLDivElement>(null);
  const [chartWidth, setChartWidth] = useState(0);
  const [fallbackTimestamp] = useState(() => Date.now());

  useEffect(() => {
    const element = chartRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.contentRect.width) setChartWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const points = useMemo(() => toChartPoints(days), [days]);
  const firstDate = points[0]?.date ?? fallbackTimestamp;
  const lastDate = points.at(-1)?.date ?? fallbackTimestamp;
  const ticks = useMemo(
    () => getOptimalTicks(chartWidth, firstDate, lastDate, points.length, isMobile, isSmallMobile),
    [chartWidth, firstDate, lastDate, points.length, isMobile, isSmallMobile]
  );

  return { chartRef, points, domain: [firstDate, lastDate], ticks, isMobile };
}
