import type { HOURLY_LEAVE_DAY_TYPES, PARTIAL_LEAVE_TYPES, SCHEDULE_DAY_TYPES } from '../constants/schedule.constants';

export type ScheduleDayType = (typeof SCHEDULE_DAY_TYPES)[number];
export type HourlyLeaveDayType = (typeof HOURLY_LEAVE_DAY_TYPES)[number];
export type LeaveDayType = Exclude<ScheduleDayType, 'work' | 'off'>;
export type PartialLeaveType = (typeof PARTIAL_LEAVE_TYPES)[number];

export interface PartialLeave {
  partialLeaveType: PartialLeaveType | null;
  partialLeaveStart: string | null;
  partialLeaveEnd: string | null;
  leaveHours: number | null;
}

export interface ScheduleDay extends PartialLeave {
  date: string;
  dayType: ScheduleDayType;
  shiftStart: string | null;
  shiftEnd: string | null;
}
