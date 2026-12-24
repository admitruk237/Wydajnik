import { toNullableHoursAndMinutes } from '../../common/utils/time.util';
import type { ScheduleDayEntity } from '../entities/schedule-day.entity';
import type { ScheduleDay } from '../types/schedule.types';

export function toScheduleDay(entity: ScheduleDayEntity): ScheduleDay {
  return {
    date: entity.date,
    dayType: entity.dayType,
    shiftStart: toNullableHoursAndMinutes(entity.shiftStart),
    shiftEnd: toNullableHoursAndMinutes(entity.shiftEnd),
    leaveHours: entity.leaveHours ?? null,
    partialLeaveType: entity.partialLeaveType ?? null,
    partialLeaveStart: toNullableHoursAndMinutes(entity.partialLeaveStart),
    partialLeaveEnd: toNullableHoursAndMinutes(entity.partialLeaveEnd),
  };
}
