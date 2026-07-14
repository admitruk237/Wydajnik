const CHART_WIDTH_THRESHOLD = 50;
const SMALL_MOBILE_TICKS = 4;
const MOBILE_TICKS = 6;
const DESKTOP_TICKS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

export function getOptimalTicks(
  chartWidth: number,
  dataMinTs: number,
  dataMaxTs: number,
  pointCount: number,
  isMobile: boolean,
  isSmallMobile: boolean,
): number[] {
  if (chartWidth <= CHART_WIDTH_THRESHOLD || pointCount <= 1) {
    return [dataMinTs, dataMaxTs];
  }

  const count = isSmallMobile ? SMALL_MOBILE_TICKS : isMobile ? MOBILE_TICKS : DESKTOP_TICKS;

  const totalDays = Math.round((dataMaxTs - dataMinTs) / DAY_MS);
  if (count <= 1 || totalDays <= 0) {
    return Array.from(new Set([dataMinTs, dataMaxTs]));
  }

  const stepDays = Math.max(1, Math.ceil(totalDays / (count - 1)));

  const ticks = Array.from({ length: count }, (_, i) => dataMaxTs - i * stepDays * DAY_MS);
  ticks.reverse();

  if (ticks[0] < dataMinTs) {
    ticks[0] = dataMinTs;
  }

  if (ticks.length > 1) {
    const diff = ticks[1] - ticks[0];
    const halfStepMs = (stepDays * DAY_MS) / 2;
    if (diff < halfStepMs) {
      ticks.splice(1, 1);
    }
  }

  return Array.from(new Set(ticks)).sort((a, b) => a - b);
}
