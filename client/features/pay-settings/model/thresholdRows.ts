import type { Threshold } from '@/shared/types/pay';
import { THRESHOLD_GAP, THRESHOLD_WIDTH } from './constants';
import type { ThresholdFormInput, ThresholdFormOutput } from './schema';

export interface ThresholdRows {
  fields: { id: string }[];
  addRow: () => void;
  removeRow: (index: number) => void;
}

export function nextThresholdRow(
  rows: ThresholdFormInput[],
  nextRate: (lastRate: number | null) => number
): ThresholdFormInput {
  const last = rows.at(-1);
  const lastMax = last ? Number(last.maxValue) : 0;
  return {
    minValue: String(lastMax + THRESHOLD_GAP),
    maxValue: String(lastMax + THRESHOLD_WIDTH),
    rate: String(nextRate(last ? Number(last.rate) : null)),
  };
}

export function toThresholdRows(thresholds: Threshold[]): ThresholdFormInput[] {
  return thresholds.map(({ minValue, maxValue, rate }) => ({
    minValue: String(minValue),
    maxValue: String(maxValue),
    rate: String(rate),
  }));
}

export function toThresholds(rows: ThresholdFormOutput[]): Threshold[] {
  return rows.map((row, index) => ({ level: index + 1, ...row }));
}
