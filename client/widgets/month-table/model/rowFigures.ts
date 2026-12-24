import { SUSPICIOUS_DAILY_POINTS, type DailyEntryRow, type MonthlySummary } from '@/entities/entry';

export interface RowFigures {
  points: number;
  productivity: number | null;
  threshold: DailyEntryRow['result']['threshold'];
  hours: number;
  managerialHours: number;
  nightHours: number;
  nightBonus: number;
  housingBonus: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
  akordBonus: number;
  total: number;
  hasSuspiciousPoints: boolean;
}

export function dayFigures(day: DailyEntryRow): RowFigures {
  return {
    points: day.totalValue,
    productivity: day.result.productivity,
    threshold: day.result.threshold,
    hours: day.hoursWorked,
    managerialHours: day.managerialHours,
    nightHours: day.nightHours,
    nightBonus: day.result.nightBonus,
    housingBonus: day.result.housingBonus,
    overtimeDayHours: day.overtimeDayHours,
    overtimeNightHours: day.overtimeNightHours,
    akordBonus: day.result.akordBonus,
    total: day.result.total,
    hasSuspiciousPoints: day.totalValue > SUSPICIOUS_DAILY_POINTS,
  };
}

export function monthFigures(monthly: MonthlySummary): RowFigures {
  return {
    points: monthly.totalValue,
    productivity: monthly.productivity,
    threshold: monthly.threshold,
    hours: monthly.totalHours,
    managerialHours: monthly.totalManagerialHours,
    nightHours: monthly.totalNightHours,
    nightBonus: monthly.nightBonus,
    housingBonus: monthly.housingBonus,
    overtimeDayHours: monthly.totalOvertimeDayHours,
    overtimeNightHours: monthly.totalOvertimeNightHours,
    akordBonus: monthly.akordBonus,
    total: monthly.total,
    hasSuspiciousPoints: false,
  };
}
