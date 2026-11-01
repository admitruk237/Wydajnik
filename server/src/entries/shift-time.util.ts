import { BadRequestException } from '@nestjs/common';

export interface ShiftResult {
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
}

const NIGHT_START_MIN = 22 * 60; // 22:00
const NIGHT_END_MIN = 30 * 60; // 06:00 next day, on the same timeline
const REGULAR_SHIFT_MIN = 8 * 60; // overtime starts after 8h

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function overlapMinutes(
  startMin: number,
  endMin: number,
  windowStart: number,
  windowEnd: number,
): number {
  // Offsets -1/0/1 cover every night window an interval bounded by a
  // sub-24h shift could touch (see computeShift's duration guard).
  let total = 0;
  for (const dayOffset of [-1, 0, 1]) {
    const ws = windowStart + dayOffset * 24 * 60;
    const we = windowEnd + dayOffset * 24 * 60;
    const overlapStart = Math.max(startMin, ws);
    const overlapEnd = Math.min(endMin, we);
    total += Math.max(0, overlapEnd - overlapStart);
  }
  return total;
}

export function computeShift(startTime: string, endTime: string): ShiftResult {
  const startMin = parseTimeToMinutes(startTime);
  const endMin = parseTimeToMinutes(endTime);

  if (startMin === endMin) {
    throw new BadRequestException(
      'Start and end time of a shift cannot be equal',
    );
  }

  const durationMin =
    endMin > startMin ? endMin - startMin : endMin - startMin + 24 * 60;
  const shiftEndMin = startMin + durationMin;

  const nightMin = overlapMinutes(
    startMin,
    shiftEndMin,
    NIGHT_START_MIN,
    NIGHT_END_MIN,
  );

  const overtimeMin = Math.max(0, durationMin - REGULAR_SHIFT_MIN);
  const overtimeStartMin = shiftEndMin - overtimeMin;
  const overtimeNightMin = overlapMinutes(
    overtimeStartMin,
    shiftEndMin,
    NIGHT_START_MIN,
    NIGHT_END_MIN,
  );
  const overtimeDayMin = overtimeMin - overtimeNightMin;

  return {
    hoursWorked: durationMin / 60,
    nightHours: nightMin / 60,
    overtimeDayHours: overtimeDayMin / 60,
    overtimeNightHours: overtimeNightMin / 60,
  };
}

const MINUTES_PER_DAY = 24 * 60;
const PLAN_ALIGNMENT_DAY_OFFSETS = [0, -1, 1];

interface MinuteInterval {
  start: number;
  end: number;
}

function toInterval(startTime: string, endTime: string): MinuteInterval {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  const duration = end > start ? end - start : end - start + MINUTES_PER_DAY;
  return { start, end: start + duration };
}

function intersect(a: MinuteInterval, b: MinuteInterval): MinuteInterval | null {
  const start = Math.max(a.start, b.start);
  const end = Math.min(a.end, b.end);
  return end > start ? { start, end } : null;
}

function alignPlanToActual(
  actual: MinuteInterval,
  plan: MinuteInterval,
): MinuteInterval {
  let best = plan;
  let bestOverlap = -1;
  for (const dayOffset of PLAN_ALIGNMENT_DAY_OFFSETS) {
    const shifted = {
      start: plan.start + dayOffset * MINUTES_PER_DAY,
      end: plan.end + dayOffset * MINUTES_PER_DAY,
    };
    const common = intersect(actual, shifted);
    const overlap = common ? common.end - common.start : 0;
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      best = shifted;
    }
  }
  return best;
}

function minutesOutside(
  actual: MinuteInterval,
  plan: MinuteInterval,
): MinuteInterval[] {
  const common = intersect(actual, plan);
  if (!common) return [actual];
  const outside: MinuteInterval[] = [];
  if (common.start > actual.start) {
    outside.push({ start: actual.start, end: common.start });
  }
  if (common.end < actual.end) {
    outside.push({ start: common.end, end: actual.end });
  }
  return outside;
}

export function computeShiftAgainstPlan(
  startTime: string,
  endTime: string,
  plannedStart: string,
  plannedEnd: string,
): ShiftResult {
  const base = computeShift(startTime, endTime);
  const actual = toInterval(startTime, endTime);
  const plan = alignPlanToActual(actual, toInterval(plannedStart, plannedEnd));

  let overtimeMin = 0;
  let overtimeNightMin = 0;
  for (const segment of minutesOutside(actual, plan)) {
    overtimeMin += segment.end - segment.start;
    overtimeNightMin += overlapMinutes(
      segment.start,
      segment.end,
      NIGHT_START_MIN,
      NIGHT_END_MIN,
    );
  }

  return {
    hoursWorked: base.hoursWorked,
    nightHours: base.nightHours,
    overtimeDayHours: (overtimeMin - overtimeNightMin) / 60,
    overtimeNightHours: overtimeNightMin / 60,
  };
}
