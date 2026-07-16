// Official Polish monthly working-hours norm ("wymiar czasu pracy"), per
// Art. 130 Kodeksu pracy — published in advance each year, not computed
// from a holiday calendar. Update this table once a year when the new
// official figures are published (e.g. via kalendarzswiat.pl or GIP).
const WORKING_HOURS_NORM: Record<number, Record<number, number>> = {
  2026: {
    1: 160,
    2: 160,
    3: 176,
    4: 168,
    5: 160,
    6: 168,
    7: 184,
    8: 160,
    9: 176,
    10: 176,
    11: 160,
    12: 160,
  },
};

const AVERAGE_ANNUAL_HOURS_FALLBACK = 2008 / 12;

export function getWorkingHoursNorm(year: number, month: number): number {
  return WORKING_HOURS_NORM[year]?.[month] ?? AVERAGE_ANNUAL_HOURS_FALLBACK;
}
