import { toDateStr } from '@/shared/lib/format';

export function defaultDate(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return toDateStr(yesterday);
}
