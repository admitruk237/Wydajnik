import type { DailyEntry } from '../entities/daily-entry.entity';

export interface ShiftHours {
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
}

export interface DerivedShift extends ShiftHours {
  dayOffHours: number;
}

export interface DerivedEntry extends DerivedShift {
  entry: DailyEntry;
  managerialHours: number;
  isDayOffWork: boolean;
  scheduledShiftStart: string | null;
  scheduledShiftEnd: string | null;
}

export interface PendingDayOffPayout {
  entryId: string;
  date: string;
  hours: number;
  amount: number;
}

export interface DayOffPayouts {
  pending: PendingDayOffPayout[];
  paidTotal: number;
}
