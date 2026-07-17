import type { DailyEntryRow } from '@/entities/entry';

/** Sum of `totalValue` for every day strictly before `date` within the same loaded month. */
export function sumPriorDaysTotal(days: DailyEntryRow[], date: string): number {
  return days
    .filter((day) => day.date < date)
    .reduce((sum, day) => sum + day.totalValue, 0);
}

/**
 * Diffs a raw workplace counter reading against the points already recorded
 * earlier in the month. If the reading is not greater than that running
 * total, the counter has reset (or this is the first entry) — the reading
 * itself becomes the day's points as-is, no subtraction.
 */
export function computeCounterDiff(counterValue: number, priorDaysTotal: number): number {
  if (counterValue <= priorDaysTotal) return counterValue;
  return counterValue - priorDaysTotal;
}
