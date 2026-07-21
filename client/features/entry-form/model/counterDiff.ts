import type { DailyEntryRow } from '@/entities/entry';


export function sumPriorDaysTotal(days: DailyEntryRow[], date: string): number {
  return days
    .filter((day) => day.date < date)
    .reduce((sum, day) => sum + day.totalValue, 0);
}


export function computeCounterDiff(counterValue: number, priorDaysTotal: number): number {
  if (counterValue <= priorDaysTotal) return counterValue;
  return counterValue - priorDaysTotal;
}
