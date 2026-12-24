import { MS_PER_DAY } from '@/shared/config/time';

const CHART_WIDTH_THRESHOLD = 50;
const SMALL_MOBILE_TICKS = 4;
const MOBILE_TICKS = 6;
const DESKTOP_TICKS = 10;

export function getOptimalTicks(
  chartWidth: number,
  dataMinTs: number,
  dataMaxTs: number,
  pointCount: number,
  isMobile: boolean,
  isSmallMobile: boolean
): number[] {
  if (chartWidth <= CHART_WIDTH_THRESHOLD || pointCount <= 1) {
    return Array.from(new Set([dataMinTs, dataMaxTs]));
  }

  const count = isSmallMobile ? SMALL_MOBILE_TICKS : isMobile ? MOBILE_TICKS : DESKTOP_TICKS;

  const totalDays = Math.round((dataMaxTs - dataMinTs) / MS_PER_DAY);
  if (count <= 1 || totalDays <= 0) {
    return Array.from(new Set([dataMinTs, dataMaxTs]));
  }

  const stepDays = Math.max(1, Math.ceil(totalDays / (count - 1)));
  const stepMs = stepDays * MS_PER_DAY;

  const rawTicks = Array.from({ length: count }, (_, i) => dataMaxTs - i * stepMs);
  const ticks = rawTicks.filter((t) => t >= dataMinTs);
  ticks.push(dataMinTs);

  const sorted = Array.from(new Set(ticks)).sort((a, b) => a - b);

  if (sorted.length > 1 && sorted[1] - sorted[0] < stepMs / 2) {
    sorted.splice(1, 1);
  }

  return sorted;
}
