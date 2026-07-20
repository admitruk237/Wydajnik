import { currentMonthString } from '@/entities/entry';

export function defaultDate(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return `${currentMonthString(yesterday)}-${String(yesterday.getDate()).padStart(2, '0')}`;
}
