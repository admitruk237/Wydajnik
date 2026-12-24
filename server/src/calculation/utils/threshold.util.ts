import type { ThresholdDef } from '../types/calculation.types';

export function sortThresholds(thresholds: ThresholdDef[]): ThresholdDef[] {
  return [...thresholds].sort((first, second) => first.minValue - second.minValue);
}

export function findThreshold(productivity: number | null, thresholds: ThresholdDef[]): ThresholdDef | null {
  if (productivity === null || !thresholds.length) return null;
  const sorted = sortThresholds(thresholds);
  const lowest = sorted[0];
  const highest = sorted[sorted.length - 1];
  if (productivity < lowest.minValue) return null;
  if (productivity > highest.maxValue) return highest;
  return sorted.find(({ minValue, maxValue }) => productivity >= minValue && productivity <= maxValue) ?? null;
}

export function thresholdRate(threshold: ThresholdDef | null): number {
  return threshold?.rate ?? 0;
}
