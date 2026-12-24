import { BadRequestException } from '@nestjs/common';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from '../../common/constants/time.constants';
import { sumBy } from '../../common/utils/sum-by.util';
import { parseTimeToMinutes } from '../../common/utils/time.util';
import { ENTRY_ERRORS, REGULAR_SHIFT_HOURS } from '../constants/entries.constants';
import type { ShiftHours } from '../types/entries.types';

interface MinuteInterval {
  start: number;
  end: number;
}

const REGULAR_SHIFT_MINUTES = REGULAR_SHIFT_HOURS * MINUTES_PER_HOUR;
const NIGHT_WINDOW: MinuteInterval = {
  start: parseTimeToMinutes('22:00'),
  end: parseTimeToMinutes('06:00') + MINUTES_PER_DAY,
};
const SAME_PREVIOUS_AND_NEXT_DAY_OFFSETS = [0, -1, 1];

function lengthOf({ start, end }: MinuteInterval): number {
  return end - start;
}

function shiftByDays({ start, end }: MinuteInterval, days: number): MinuteInterval {
  return { start: start + days * MINUTES_PER_DAY, end: end + days * MINUTES_PER_DAY };
}

function toInterval(startTime: string, endTime: string): MinuteInterval {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  return { start, end: end > start ? end : end + MINUTES_PER_DAY };
}

function intersect(first: MinuteInterval, second: MinuteInterval): MinuteInterval | null {
  const start = Math.max(first.start, second.start);
  const end = Math.min(first.end, second.end);
  return end > start ? { start, end } : null;
}

function overlapMinutes(first: MinuteInterval, second: MinuteInterval): number {
  const common = intersect(first, second);
  return common ? lengthOf(common) : 0;
}

function nightMinutes(interval: MinuteInterval): number {
  return sumBy(SAME_PREVIOUS_AND_NEXT_DAY_OFFSETS, (dayOffset) =>
    overlapMinutes(interval, shiftByDays(NIGHT_WINDOW, dayOffset)),
  );
}

function alignPlanToActual(actual: MinuteInterval, plan: MinuteInterval): MinuteInterval {
  const candidates = SAME_PREVIOUS_AND_NEXT_DAY_OFFSETS.map((dayOffset) => shiftByDays(plan, dayOffset));
  return candidates.reduce((best, candidate) =>
    overlapMinutes(actual, candidate) > overlapMinutes(actual, best) ? candidate : best,
  );
}

function intervalsOutsidePlan(actual: MinuteInterval, plan: MinuteInterval): MinuteInterval[] {
  const common = intersect(actual, plan);
  if (!common) return [actual];
  return [
    { start: actual.start, end: common.start },
    { start: common.end, end: actual.end },
  ].filter((interval) => lengthOf(interval) > 0);
}

function toShiftHours(actual: MinuteInterval, overtime: MinuteInterval[]): ShiftHours {
  const overtimeMinutes = sumBy(overtime, lengthOf);
  const overtimeNightMinutes = sumBy(overtime, nightMinutes);
  return {
    hoursWorked: lengthOf(actual) / MINUTES_PER_HOUR,
    nightHours: nightMinutes(actual) / MINUTES_PER_HOUR,
    overtimeDayHours: (overtimeMinutes - overtimeNightMinutes) / MINUTES_PER_HOUR,
    overtimeNightHours: overtimeNightMinutes / MINUTES_PER_HOUR,
  };
}

function toWorkedInterval(startTime: string, endTime: string): MinuteInterval {
  if (parseTimeToMinutes(startTime) === parseTimeToMinutes(endTime)) {
    throw new BadRequestException(ENTRY_ERRORS.SHIFT_BOUNDS_EQUAL);
  }
  return toInterval(startTime, endTime);
}

export function computeShift(startTime: string, endTime: string): ShiftHours {
  const actual = toWorkedInterval(startTime, endTime);
  const overtimeStart = Math.min(actual.start + REGULAR_SHIFT_MINUTES, actual.end);
  return toShiftHours(actual, [{ start: overtimeStart, end: actual.end }]);
}

export function computeShiftAgainstPlan(
  startTime: string,
  endTime: string,
  plannedStart: string,
  plannedEnd: string,
): ShiftHours {
  const actual = toWorkedInterval(startTime, endTime);
  const plan = alignPlanToActual(actual, toInterval(plannedStart, plannedEnd));
  return toShiftHours(actual, intervalsOutsidePlan(actual, plan));
}
