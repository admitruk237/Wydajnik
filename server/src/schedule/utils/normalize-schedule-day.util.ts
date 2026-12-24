import { BadRequestException } from '@nestjs/common';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from '../../common/constants/time.constants';
import { parseTimeToMinutes } from '../../common/utils/time.util';
import {
  DEFAULT_LEAVE_HOURS,
  HOURLY_LEAVE_DAY_TYPES,
  MAX_LEAVE_HOURS,
  SCHEDULE_ERRORS,
} from '../constants/schedule.constants';
import type { ScheduleDayBody } from '../dto';
import type { HourlyLeaveDayType, PartialLeave, ScheduleDay, ScheduleDayType } from '../types/schedule.types';

type Shift = Pick<ScheduleDay, 'shiftStart' | 'shiftEnd'>;

const NO_SHIFT: Shift = { shiftStart: null, shiftEnd: null };

const NO_PARTIAL_LEAVE: PartialLeave = {
  partialLeaveType: null,
  partialLeaveStart: null,
  partialLeaveEnd: null,
  leaveHours: null,
};

function isHourlyLeave(dayType: ScheduleDayType): dayType is HourlyLeaveDayType {
  return HOURLY_LEAVE_DAY_TYPES.some((hourlyLeave) => hourlyLeave === dayType);
}

function hoursBetween(start: string, end: string): number {
  const minutes = parseTimeToMinutes(end) - parseTimeToMinutes(start);
  return ((minutes + MINUTES_PER_DAY) % MINUTES_PER_DAY) / MINUTES_PER_HOUR;
}

function resolveLeaveHours(leaveHours: number | null | undefined): number {
  const hours = leaveHours ?? DEFAULT_LEAVE_HOURS;
  if (hours <= 0 || hours > MAX_LEAVE_HOURS) {
    throw new BadRequestException(SCHEDULE_ERRORS.LEAVE_HOURS_OUT_OF_RANGE);
  }
  return hours;
}

function resolvePartialLeave({ partialLeaveType, partialLeaveStart, partialLeaveEnd }: ScheduleDayBody): PartialLeave {
  if (!partialLeaveType) return NO_PARTIAL_LEAVE;
  if (!partialLeaveStart || !partialLeaveEnd || partialLeaveStart === partialLeaveEnd) {
    throw new BadRequestException(SCHEDULE_ERRORS.PARTIAL_LEAVE_NEEDS_TIMES);
  }
  return {
    partialLeaveType,
    partialLeaveStart,
    partialLeaveEnd,
    leaveHours: hoursBetween(partialLeaveStart, partialLeaveEnd),
  };
}

function resolveShift({ shiftStart, shiftEnd }: ScheduleDayBody): Shift {
  if (!shiftStart && !shiftEnd) return NO_SHIFT;
  if (!shiftStart || !shiftEnd) throw new BadRequestException(SCHEDULE_ERRORS.WORK_DAY_NEEDS_SHIFT);
  if (shiftStart === shiftEnd) throw new BadRequestException(SCHEDULE_ERRORS.SHIFT_BOUNDS_EQUAL);
  return { shiftStart, shiftEnd };
}

export function normalizeScheduleDay(day: ScheduleDayBody): ScheduleDay {
  const { date, dayType } = day;
  if (dayType === 'work') return { date, dayType, ...resolvePartialLeave(day), ...resolveShift(day) };
  const leaveHours = isHourlyLeave(dayType) ? resolveLeaveHours(day.leaveHours) : null;
  return { date, dayType, ...NO_SHIFT, ...NO_PARTIAL_LEAVE, leaveHours };
}
