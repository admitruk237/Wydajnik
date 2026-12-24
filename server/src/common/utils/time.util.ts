import { MINUTES_PER_HOUR } from '../constants/time.constants';

const HOURS_AND_MINUTES_LENGTH = 'HH:mm'.length;

export function toHoursAndMinutes(time: string): string {
  return time.slice(0, HOURS_AND_MINUTES_LENGTH);
}

export function toNullableHoursAndMinutes(time: string | null | undefined): string | null {
  return time ? toHoursAndMinutes(time) : null;
}

export function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * MINUTES_PER_HOUR + minutes;
}
