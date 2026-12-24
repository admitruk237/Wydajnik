import { toHoursAndMinutes } from '../../common/utils/time.util';
import type { ScheduleDay } from '../../schedule/types/schedule.types';
import type { DailyEntry } from '../entities/daily-entry.entity';
import type { DerivedEntry, DerivedShift } from '../types/entries.types';
import { computeShift, computeShiftAgainstPlan } from './shift-time.util';

export function deriveShift(startTime: string, endTime: string, plan: ScheduleDay | null): DerivedShift {
  if (plan?.dayType === 'off') {
    const shift = computeShift(startTime, endTime);
    return { ...shift, overtimeDayHours: 0, overtimeNightHours: 0, dayOffHours: shift.hoursWorked };
  }
  if (plan?.dayType === 'work' && plan.shiftStart && plan.shiftEnd) {
    return { ...computeShiftAgainstPlan(startTime, endTime, plan.shiftStart, plan.shiftEnd), dayOffHours: 0 };
  }
  return { ...computeShift(startTime, endTime), dayOffHours: 0 };
}

function storedShift(entry: DailyEntry): DerivedShift {
  return {
    hoursWorked: Number(entry.hoursWorked),
    nightHours: Number(entry.nightHours),
    overtimeDayHours: Number(entry.overtimeDayHours),
    overtimeNightHours: Number(entry.overtimeNightHours),
    dayOffHours: 0,
  };
}

export function deriveEntry(entry: DailyEntry, plan: ScheduleDay | null): DerivedEntry {
  const { startTime, endTime } = entry;
  const shift =
    startTime && endTime
      ? deriveShift(toHoursAndMinutes(startTime), toHoursAndMinutes(endTime), plan)
      : storedShift(entry);
  return {
    ...shift,
    entry,
    managerialHours: Number(entry.managerialHours),
    isDayOffWork: shift.dayOffHours > 0,
    scheduledShiftStart: plan?.shiftStart ?? null,
    scheduledShiftEnd: plan?.shiftEnd ?? null,
  };
}
