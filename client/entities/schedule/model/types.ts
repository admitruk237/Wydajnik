export type ScheduleDayType = 'work' | 'off' | 'vacation' | 'childcare' | 'sick';

export interface ScheduleDay {
  date: string;
  dayType: ScheduleDayType;
  shiftStart: string | null;
  shiftEnd: string | null;
  leaveHours: number | null;
}

export interface ScheduleResponse {
  days: ScheduleDay[];
}

export interface SaveScheduleDto {
  days: ScheduleDay[];
}
