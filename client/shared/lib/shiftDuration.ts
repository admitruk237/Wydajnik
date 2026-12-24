import { HOURS_PER_DAY, MINUTES_PER_HOUR, TIME_PATTERN } from '@/shared/config/time';

const MINUTES_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR;
const NIGHT_START_MINUTE = 22 * MINUTES_PER_HOUR;
const NIGHT_END_MINUTE = 30 * MINUTES_PER_HOUR;
const NEIGHBOURING_DAY_OFFSETS = [-1, 0, 1];

export interface ShiftDuration {
  totalHours: number;
  nightHours: number;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * MINUTES_PER_HOUR + minutes;
}

function nightOverlapMinutes(startMinute: number, endMinute: number): number {
  return NEIGHBOURING_DAY_OFFSETS.reduce((total, dayOffset) => {
    const nightStart = NIGHT_START_MINUTE + dayOffset * MINUTES_PER_DAY;
    const nightEnd = NIGHT_END_MINUTE + dayOffset * MINUTES_PER_DAY;
    const overlap = Math.min(endMinute, nightEnd) - Math.max(startMinute, nightStart);
    return total + Math.max(0, overlap);
  }, 0);
}

export function getShiftDuration(start: string | null, end: string | null): ShiftDuration | null {
  if (!start || !end || !TIME_PATTERN.test(start) || !TIME_PATTERN.test(end)) {
    return null;
  }
  const startMinute = toMinutes(start);
  const endMinute = toMinutes(end);
  if (startMinute === endMinute) return null;
  const durationMinutes = (endMinute - startMinute + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const nightMinutes = nightOverlapMinutes(startMinute, startMinute + durationMinutes);
  return {
    totalHours: durationMinutes / MINUTES_PER_HOUR,
    nightHours: nightMinutes / MINUTES_PER_HOUR,
  };
}
