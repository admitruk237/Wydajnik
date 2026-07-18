import type { ThresholdDef, PaymentType } from '@/entities/settings';

export interface DailyResult {
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  total: number;
}

export interface MonthlySummary {
  totalValue: number;
  totalHours: number;
  totalNightHours: number;
  totalOvertimeDayHours: number;
  totalOvertimeNightHours: number;
  customBonusesTotal: number;
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  total: number;
  netTotal: number | null;
}

export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  nextThreshold: ThresholdDef | null;
  productivity: number | null;
  paymentType: PaymentType;
  avgDailyHours: number | null;
  pointsBuffer: number | null;
  pointsBufferPerHour: number | null;
  pointsToNext: number | null;
}

export interface DailyEntryRow {
  id: string;
  date: string;
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
  startTime: string | null;
  endTime: string | null;
  result: DailyResult;
}

export interface MonthResponse {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
  widgets: WidgetData;
}

export interface UpsertEntryDto {
  date: string;
  totalValue: number;
  startTime: string;
  endTime: string;
}

export interface CreateSummaryEntryDto {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
}

export interface CreateSummaryEntryResult {
  id: string;
  date: string;
}
