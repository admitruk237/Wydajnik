import type { DailyResult, MonthlySummary, WidgetData } from '../../../calculation/types/calculation.types';
import type { PendingDayOffPayout } from '../../types/entries.types';

export class DayResponse {
  public readonly id!: string;
  public readonly date!: string;
  public readonly totalValue!: number;
  public readonly hoursWorked!: number;
  public readonly managerialHours!: number;
  public readonly nightHours!: number;
  public readonly overtimeDayHours!: number;
  public readonly overtimeNightHours!: number;
  public readonly startTime!: string | null;
  public readonly endTime!: string | null;
  public readonly isDayOffWork!: boolean;
  public readonly dayOffHours!: number;
  public readonly scheduledShiftStart!: string | null;
  public readonly scheduledShiftEnd!: string | null;
  public readonly result!: DailyResult;
}

export interface MonthlySummaryResponse extends MonthlySummary {
  readonly dayOffPayoutTotal: number;
  readonly pendingDayOffPayouts: PendingDayOffPayout[];
}

export class MonthResponse {
  public readonly days!: DayResponse[];
  public readonly monthly!: MonthlySummaryResponse;
  public readonly widgets!: WidgetData;
}
