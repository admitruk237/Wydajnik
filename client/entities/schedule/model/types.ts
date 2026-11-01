export type ScheduleDayType =
  | 'work'
  | 'off'
  | 'vacation'
  | 'childcare'
  | 'sick'
  | 'force_majeure';

export type PartialLeaveType = 'childcare' | 'force_majeure';

export interface ScheduleDay {
  date: string;
  dayType: ScheduleDayType;
  shiftStart: string | null;
  shiftEnd: string | null;
  leaveHours: number | null;
  partialLeaveType: PartialLeaveType | null;
  partialLeaveStart: string | null;
  partialLeaveEnd: string | null;
}

export interface ScheduleResponse {
  days: ScheduleDay[];
}

export interface SaveScheduleDto {
  days: ScheduleDay[];
}
