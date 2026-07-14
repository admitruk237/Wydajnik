import type { ThresholdDef } from '@/entities/settings';

export interface DailyResult {
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  total: number;
}

export interface MonthlySummary {
  totalValue: number;
  totalHours: number;
  totalNightHours: number;
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  total: number;
}

export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  nextThreshold: ThresholdDef | null;
  productivity: number | null;
  paymentType: 'per_hour' | 'per_package';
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
  startTime: string;
  endTime: string;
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
