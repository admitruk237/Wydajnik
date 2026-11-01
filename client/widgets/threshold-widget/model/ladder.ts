import type { ScaleSegment } from '@/shared/ui/segmented-scale';


export interface LadderThreshold {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

export type LadderMarker =
  | { kind: 'noData' }
  | { kind: 'top' }
  | { kind: 'toNext'; level: number; delta: number; rate: number };

const RATE_FRACTION_DIGITS = 4;

export function formatRate(rate: number): string {
  return Number(rate.toFixed(RATE_FRACTION_DIGITS)).toString();
}

export function sortThresholds(thresholds: LadderThreshold[]): LadderThreshold[] {
  return [...thresholds].sort((a, b) => a.minValue - b.minValue);
}

export function findActiveIndex(ladder: LadderThreshold[], productivity: number | null): number | null {
  if (productivity === null) return null;
  let activeIndex: number | null = null;
  ladder.forEach((threshold, index) => {
    if (productivity >= threshold.minValue) activeIndex = index;
  });
  return activeIndex;
}

export function calculateActiveProgress(
  ladder: LadderThreshold[],
  activeIndex: number | null,
  productivity: number | null,
): number {
  if (activeIndex === null || productivity === null) return 0;
  const { minValue, maxValue } = ladder[activeIndex];
  const range = maxValue - minValue;
  if (range <= 0) return 1;
  return Math.min(1, Math.max(0, (productivity - minValue) / range));
}

export function buildLadderSegments(ladder: LadderThreshold[], currency: string): ScaleSegment[] {
  return ladder.map((threshold) => ({
    key: String(threshold.level),
    label: String(threshold.level),
    caption: `${formatRate(threshold.rate)} ${currency}`,
  }));
}

export function resolveLadderMarker(
  ladder: LadderThreshold[],
  activeIndex: number | null,
  productivity: number | null,
): LadderMarker {
  if (productivity === null || ladder.length === 0) return { kind: 'noData' };
  const nextIndex = activeIndex === null ? 0 : activeIndex + 1;
  const next = ladder[nextIndex];
  if (!next) return { kind: 'top' };
  return {
    kind: 'toNext',
    level: next.level,
    delta: next.minValue - productivity,
    rate: next.rate,
  };
}
