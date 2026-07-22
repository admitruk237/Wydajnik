import type { DailyEntryRow } from '@/entities/entry';


export function sumPriorDaysTotal(days: DailyEntryRow[], date: string): number {
  return days
    .filter((day) => day.date < date)
    .reduce((sum, day) => sum + day.totalValue, 0);
}


export function isCounterValueValid(counterValue: number, priorDaysTotal: number): boolean {
  return counterValue > priorDaysTotal;
}

export function computeCounterDiff(counterValue: number, priorDaysTotal: number): number {
  return counterValue - priorDaysTotal;
}
