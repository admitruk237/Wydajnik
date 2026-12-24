import { sumBy } from '../../common/utils/sum-by.util';
import { DEFAULT_LEAVE_HOURS } from '../../schedule/constants/schedule.constants';
import type { HourlyLeaveDayType, ScheduleDay } from '../../schedule/types/schedule.types';

export function sumLeaveHours(plans: ScheduleDay[], leaveType: HourlyLeaveDayType): number {
  const fullDays = plans.filter(({ dayType }) => dayType === leaveType);
  const partialDays = plans.filter(
    ({ dayType, partialLeaveType }) => dayType === 'work' && partialLeaveType === leaveType,
  );
  return (
    sumBy(fullDays, ({ leaveHours }) => leaveHours ?? DEFAULT_LEAVE_HOURS) +
    sumBy(partialDays, ({ leaveHours }) => leaveHours ?? 0)
  );
}

export function countSickDays(plans: ScheduleDay[]): number {
  return plans.filter(({ dayType }) => dayType === 'sick').length;
}
