import type { DailyResult } from '../../calculation/types/calculation.types';
import { toNullableHoursAndMinutes } from '../../common/utils/time.util';
import type { DayResponse } from '../dto';
import type { DerivedEntry } from '../types/entries.types';

export function toDayResponse({ entry, ...derived }: DerivedEntry, result: DailyResult): DayResponse {
  return {
    id: entry.id,
    date: entry.date,
    totalValue: Number(entry.totalValue),
    startTime: toNullableHoursAndMinutes(entry.startTime),
    endTime: toNullableHoursAndMinutes(entry.endTime),
    ...derived,
    result,
  };
}
