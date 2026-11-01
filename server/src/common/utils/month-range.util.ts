export interface MonthDateRange {
  start: string;
  end: string;
}

export function monthDateRange(month: string): MonthDateRange {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  const start = `${year}-${String(mon).padStart(2, '0')}-01`;
  const lastDay = new Date(year, mon, 0).getDate();
  const end = `${year}-${String(mon).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}
