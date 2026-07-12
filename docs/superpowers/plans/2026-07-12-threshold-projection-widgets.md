# Threshold + Month-End Projection Widgets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend the dashboard's "current threshold" widget with rate/exact productivity/buffer-in-hours, and replace the old 7-day "buffer" widget with a 3-day "end-of-month projection" widget showing how many working days are left, how many can be skipped while staying on the current threshold (or the minimum productivity needed if not), and — when realistically achievable (≤300 pts/hour) — what it takes to reach the next threshold, including projected PLN earnings.

**Architecture:** Server (`CalculationService.calculateWidgets`) gains three new `WidgetData` fields (`productivity`, `nextThreshold`, `paymentType`) that were computed internally before but never returned, plus drops the unused `estimatedUnitsToNext`. All date-dependent projection math (remaining working days, rest-day/minimum-rate/push-to-next calculations) stays client-side as pure functions, consistent with how `isInLastSevenDaysOfMonth` already lives in `client/lib/month.ts` — this avoids a new API contract for "today"-dependent numbers.

**Tech Stack:** NestJS server (Jest, run from `server/`), Next.js client (Vitest for pure-function libs under `client/lib/*.test.ts`, no component-test harness — UI tasks verified manually).

## Global Constraints

- Work week = every day except Saturday. Sunday is a working day. Public holidays and personal days off are explicitly out of scope for this change.
- "Запас у годинах" (buffer in hours) = `pointsBuffer / currentThreshold.minValue` — hours of zero-output work that still keep the average at/above the current threshold's minimum. `null` when `currentThreshold` is null, `pointsBuffer` is null, or `currentThreshold.minValue <= 0`.
- Minimum sustainable productivity for remaining working hours = `max(0, currentThreshold.minValue - pointsBuffer / remainingWorkHours)`, where `remainingWorkHours = remainingWorkingDays * avgDailyHours`.
- "Push to next" required rate = `nextThreshold.minValue + pointsToNext / remainingWorkHours`. Only surfaced (achievable) when `<= 300` (`REALISTIC_MAX_RATE_PER_HOUR`).
- Potential monthly earnings when pushing to next threshold (base pay only, no night/housing bonus projection): `per_hour` → `nextThreshold.rate * (totalHours + remainingWorkHours)`; `per_package` → `nextThreshold.rate * (totalValue + totalPointsNeeded)`.
- The "end-of-month projection" section is shown when the displayed month is the real current month AND today is within the last 3 days of that month (was 7 days — this change narrows it, and only for this section, not for anything else).
- Spec reference: `docs/superpowers/specs/2026-07-12-threshold-projection-widgets-design.md`.

---

### Task 1: Server — expose productivity/nextThreshold/paymentType, drop estimatedUnitsToNext

**Files:**
- Modify: `server/src/calculation/calculation.types.ts`
- Modify: `server/src/calculation/calculation.service.ts`
- Modify: `server/src/calculation/calculation.service.spec.ts`

**Interfaces:**
- Produces: `WidgetData` gains `nextThreshold: ThresholdDef | null`, `productivity: number | null`, `paymentType: PaymentType`; loses `estimatedUnitsToNext`. `CalculationService.calculateWidgets` signature unchanged (`(entries: DailyInput[], settings: CalcSettings): WidgetData`). Consumed by Task 5 (client types) and Task 7 (dashboard wiring).

- [ ] **Step 1: Write the failing tests**

Replace the `describe('CalculationService.calculateWidgets', ...)` block (currently the last block in the file) in `server/src/calculation/calculation.service.spec.ts` with:

```ts
describe('CalculationService.calculateWidgets', () => {
  const svc = new CalculationService();

  it('computes buffer to current, productivity, and paymentType with no next threshold at the top bracket', () => {
    const entries = [
      { totalValue: 1400, hoursWorked: 9, nightHours: 0 },
      { totalValue: 1600, hoursWorked: 9, nightHours: 0 },
    ];
    const w = svc.calculateWidgets(entries, perHour);
    // productivity 166.67, current level 4 (min 156, top bracket) -> no next
    expect(w.currentThreshold?.level).toBe(4);
    expect(w.nextThreshold).toBeNull();
    expect(w.productivity).toBeCloseTo(166.67, 1);
    expect(w.paymentType).toBe('per_hour');
    expect(w.avgDailyHours).toBeCloseTo(9);
    // buffer = 3000 - 156*18 = 3000 - 2808 = 192
    expect(w.pointsBuffer).toBeCloseTo(192);
    expect(w.pointsBufferPerHour).toBeCloseTo(10.67, 1);
    expect(w.pointsToNext).toBeNull();
  });

  it('returns the next threshold when below the top bracket', () => {
    const entries = [{ totalValue: 1200, hoursWorked: 10, nightHours: 0 }];
    const w = svc.calculateWidgets(entries, perHour);
    // productivity 120 -> level 2 (100-145.99, rate 28); next = level 3 (min 146)
    expect(w.currentThreshold?.level).toBe(2);
    expect(w.productivity).toBeCloseTo(120);
    expect(w.nextThreshold?.level).toBe(3);
    expect(w.nextThreshold?.minValue).toBe(146);
    // pointsToNext = 146*10 - 1200 = 260
    expect(w.pointsToNext).toBeCloseTo(260);
  });

  it('still returns paymentType and nulls when there are no hours worked', () => {
    const w = svc.calculateWidgets([], perHour);
    expect(w.currentThreshold).toBeNull();
    expect(w.nextThreshold).toBeNull();
    expect(w.productivity).toBeNull();
    expect(w.paymentType).toBe('per_hour');
    expect(w.avgDailyHours).toBeNull();
    expect(w.pointsBuffer).toBeNull();
    expect(w.pointsToNext).toBeNull();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run (from `server/`): `npm test -- calculation.service`
Expected: FAIL — ts-jest compile error, since the test literals reference `w.nextThreshold`/`w.paymentType` which don't exist yet on `WidgetData`.

- [ ] **Step 3: Update `WidgetData`**

In `server/src/calculation/calculation.types.ts`, replace:

```ts
export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  avgDailyHours: number | null;
  pointsBuffer: number | null;
  pointsBufferPerHour: number | null;
  pointsToNext: number | null;
  estimatedUnitsToNext: number | null;
}
```

with:

```ts
export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  nextThreshold: ThresholdDef | null;
  productivity: number | null;
  paymentType: PaymentType;
  avgDailyHours: number | null;
  pointsBuffer: number | null;
  pointsBufferPerHour: number | null;
  pointsToNext: number | null;
}
```

- [ ] **Step 4: Update `calculateWidgets`**

In `server/src/calculation/calculation.service.ts`, replace the whole `calculateWidgets` method with:

```ts
  calculateWidgets(
    entries: DailyInput[],
    settings: CalcSettings,
  ): WidgetData {
    const totalValue = entries.reduce((s, e) => s + e.totalValue, 0);
    const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0);
    const avgDailyHours = entries.length ? totalHours / entries.length : null;

    if (totalHours <= 0) {
      return {
        currentThreshold: null,
        nextThreshold: null,
        productivity: null,
        paymentType: settings.paymentType,
        avgDailyHours,
        pointsBuffer: null,
        pointsBufferPerHour: null,
        pointsToNext: null,
      };
    }

    const productivity = totalValue / totalHours;
    const current = this.findThreshold(productivity, settings.thresholds);

    let pointsBuffer: number | null = null;
    let pointsBufferPerHour: number | null = null;
    if (current) {
      pointsBuffer = this.round(totalValue - current.minValue * totalHours);
      pointsBufferPerHour = this.round(productivity - current.minValue);
    }

    const sorted = [...settings.thresholds].sort(
      (a, b) => a.minValue - b.minValue,
    );
    const next = current
      ? sorted.find((t) => t.minValue > current.maxValue) ?? null
      : sorted[0] ?? null;

    let pointsToNext: number | null = null;
    if (next) {
      pointsToNext = this.round(next.minValue * totalHours - totalValue);
    }

    return {
      currentThreshold: current,
      nextThreshold: next,
      productivity: this.round(productivity),
      paymentType: settings.paymentType,
      avgDailyHours: avgDailyHours ? this.round(avgDailyHours) : null,
      pointsBuffer,
      pointsBufferPerHour,
      pointsToNext,
    };
  }
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npm test -- calculation.service`
Expected: PASS — all tests green

- [ ] **Step 6: Run the full server test suite**

Run (from `server/`): `npm test`
Expected: PASS — every spec file green (including `entries.service.spec.ts`, which consumes `CalculationService` but doesn't touch `WidgetData` shape directly, so it should be unaffected)

- [ ] **Step 7: Commit**

```bash
git add server/src/calculation/calculation.types.ts server/src/calculation/calculation.service.ts server/src/calculation/calculation.service.spec.ts
git commit -m "feat(server): expose productivity/nextThreshold/paymentType in widgets, drop estimatedUnitsToNext"
```

---

### Task 2: Client — remaining working days + 3-day window helper

**Files:**
- Modify: `client/lib/month.ts`
- Modify: `client/lib/month.test.ts`

**Interfaces:**
- Produces: `remainingWorkingDays(date: string): number`, `isInLastThreeDaysOfMonth(date: string): boolean`. Both consumed by Task 7 (`dashboard/page.tsx`).

- [ ] **Step 1: Write the failing tests**

In `client/lib/month.test.ts`, update the import line and add two new `describe` blocks. Replace the import line:

```ts
import { describe, it, expect } from 'vitest';
import {
  daysInMonth,
  isInLastSevenDaysOfMonth,
  currentMonthString,
  shiftMonth,
} from './month';
```

with:

```ts
import { describe, it, expect } from 'vitest';
import {
  daysInMonth,
  isInLastSevenDaysOfMonth,
  isInLastThreeDaysOfMonth,
  remainingWorkingDays,
  currentMonthString,
  shiftMonth,
} from './month';
```

Then append these two new `describe` blocks at the end of the file (after the existing `describe('shiftMonth', ...)` block):

```ts
describe('isInLastThreeDaysOfMonth', () => {
  it('is true for the last day of a 30-day month', () => {
    expect(isInLastThreeDaysOfMonth('2026-06-30')).toBe(true);
  });

  it('is true exactly 3 days from the end (day 28 of a 30-day month)', () => {
    expect(isInLastThreeDaysOfMonth('2026-06-28')).toBe(true);
  });

  it('is false 4 days from the end (day 27 of a 30-day month)', () => {
    expect(isInLastThreeDaysOfMonth('2026-06-27')).toBe(false);
  });
});

describe('remainingWorkingDays', () => {
  it('counts remaining days in July 2026 excluding Saturdays (none in range)', () => {
    // 2026-07-28 (Tue) through 2026-07-31 (Fri) — no Saturday in this range
    expect(remainingWorkingDays('2026-07-28')).toBe(4);
  });

  it('excludes a Saturday that falls within the remaining range', () => {
    // 2026-07-24 (Fri) through 2026-07-31 (Fri) — 8 days total, minus Sat 2026-07-25
    expect(remainingWorkingDays('2026-07-24')).toBe(7);
  });

  it('excludes the start date itself when it is a Saturday', () => {
    // 2026-07-25 (Sat) through 2026-07-31 (Fri) — 7 days total, minus the Saturday itself
    expect(remainingWorkingDays('2026-07-25')).toBe(6);
  });

  it('counts a Sunday as a working day', () => {
    // 2026-07-26 (Sun) through 2026-07-31 (Fri) — 6 days, no Saturday in range
    expect(remainingWorkingDays('2026-07-26')).toBe(6);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run (from `client/`): `npm test -- month`
Expected: FAIL — `isInLastThreeDaysOfMonth`/`remainingWorkingDays` are not exported from `./month`

- [ ] **Step 3: Implement the new functions**

Replace the full content of `client/lib/month.ts`:

```ts
/** Number of days in a "YYYY-MM" month string. */
export function daysInMonth(month: string): number {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  // Day 0 of next month = last day of this month.
  return new Date(year, mon, 0).getDate();
}

function isWithinLastDaysOfMonth(date: string, days: number): boolean {
  const [year, mon, day] = date.split('-').map((part) => parseInt(part, 10));
  const total = daysInMonth(`${year}-${String(mon).padStart(2, '0')}`);
  return day > total - days;
}

/**
 * Returns true if the given "YYYY-MM-DD" date falls within the last 7 days
 * of its month (inclusive).
 */
export function isInLastSevenDaysOfMonth(date: string): boolean {
  return isWithinLastDaysOfMonth(date, 7);
}

/**
 * Returns true if the given "YYYY-MM-DD" date falls within the last 3 days
 * of its month (inclusive), i.e. the end-of-month projection widget should
 * be shown.
 */
export function isInLastThreeDaysOfMonth(date: string): boolean {
  return isWithinLastDaysOfMonth(date, 3);
}

/**
 * Counts the remaining days in the month from `date` (inclusive) through
 * month-end, excluding Saturdays (always a day off). Sunday counts as a
 * working day.
 */
export function remainingWorkingDays(date: string): number {
  const [year, mon, day] = date.split('-').map((part) => parseInt(part, 10));
  const total = daysInMonth(`${year}-${String(mon).padStart(2, '0')}`);
  let count = 0;
  for (let d = day; d <= total; d++) {
    const weekday = new Date(year, mon - 1, d).getDay(); // 0=Sun..6=Sat
    if (weekday !== 6) count++;
  }
  return count;
}

/** Formats a Date as "YYYY-MM" using local time. */
export function currentMonthString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/** Shifts a "YYYY-MM" string by `delta` months (can be negative). */
export function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  const date = new Date(year, mon - 1 + delta, 1);
  return currentMonthString(date);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- month`
Expected: PASS — all tests green (existing `daysInMonth`/`isInLastSevenDaysOfMonth`/`currentMonthString`/`shiftMonth` tests unaffected, since `isInLastSevenDaysOfMonth`'s behavior is unchanged after the refactor)

- [ ] **Step 5: Commit**

```bash
git add client/lib/month.ts client/lib/month.test.ts
git commit -m "feat(client): add remainingWorkingDays and 3-day window helper"
```

---

### Task 3: Client — split decimal hours into hours/minutes

**Files:**
- Modify: `client/lib/format.ts`
- Modify: `client/lib/format.test.ts`

**Interfaces:**
- Produces: `splitHoursMinutes(hours: number): { hours: number; minutes: number }`. Consumed by Task 6 (`threshold-widget.tsx`).

- [ ] **Step 1: Write the failing tests**

In `client/lib/format.test.ts`, update the import line and append a new `describe` block. Replace:

```ts
import { describe, it, expect } from 'vitest';
import { formatCurrency, formatNumber, formatHours } from './format';
```

with:

```ts
import { describe, it, expect } from 'vitest';
import { formatCurrency, formatNumber, formatHours, splitHoursMinutes } from './format';
```

Append at the end of the file:

```ts
describe('splitHoursMinutes', () => {
  it('splits a decimal hours value into whole hours and minutes', () => {
    expect(splitHoursMinutes(6.9)).toEqual({ hours: 6, minutes: 54 });
  });

  it('returns zero for zero hours', () => {
    expect(splitHoursMinutes(0)).toEqual({ hours: 0, minutes: 0 });
  });

  it('rolls minutes over into an extra hour when rounding reaches 60', () => {
    expect(splitHoursMinutes(1.999)).toEqual({ hours: 2, minutes: 0 });
  });

  it('handles whole hours with no remainder', () => {
    expect(splitHoursMinutes(8)).toEqual({ hours: 8, minutes: 0 });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run (from `client/`): `npm test -- format`
Expected: FAIL — `splitHoursMinutes` is not exported from `./format`

- [ ] **Step 3: Implement `splitHoursMinutes`**

In `client/lib/format.ts`, add (after the existing `formatHours` function):

```ts
export function splitHoursMinutes(hours: number): { hours: number; minutes: number } {
  const totalMinutes = Math.round(hours * 60);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- format`
Expected: PASS — all tests green

- [ ] **Step 5: Commit**

```bash
git add client/lib/format.ts client/lib/format.test.ts
git commit -m "feat(client): add splitHoursMinutes for hour/minute display"
```

---

### Task 4: Client — stay-on-threshold and push-to-next projection math

**Files:**
- Create: `client/lib/projection.ts`
- Create: `client/lib/projection.test.ts`

**Interfaces:**
- Produces: `REALISTIC_MAX_RATE_PER_HOUR` (= 300), `ThresholdSummary`, `calculateStayOnThreshold(currentThreshold, pointsBuffer, avgDailyHours, remainingWorkingDays): StayOnThresholdProjection` (`{ restableHours, restableDays, fullyCovered, minSustainableRate }`), `PushToNextInput`, `calculatePushToNext(input: PushToNextInput): PushToNextProjection` (`{ achievable, totalPointsNeeded, requiredRatePerHour, potentialMonthlyEarnings }`). Consumed by Task 6 (`threshold-widget.tsx`) and Task 7 (`buffer-widget.tsx`).

- [ ] **Step 1: Write the failing tests**

Create `client/lib/projection.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  calculateStayOnThreshold,
  calculatePushToNext,
  REALISTIC_MAX_RATE_PER_HOUR,
} from './projection';

const currentThreshold = { level: 3, minValue: 146, maxValue: 155.99, rate: 30 };
const nextThreshold = { level: 4, minValue: 156, maxValue: 999, rate: 33 };

describe('calculateStayOnThreshold', () => {
  it('computes restable hours/days and a positive minimum sustainable rate when buffer is partial', () => {
    const r = calculateStayOnThreshold(currentThreshold, 1020, 10, 3);
    expect(r.restableHours).toBeCloseTo(6.99, 2); // 1020 / 146
    expect(r.fullyCovered).toBe(false); // 6.99h < 30h remaining
    expect(r.restableDays).toBeCloseTo(0.7, 1); // min(6.99/10, 3)
    expect(r.minSustainableRate).toBeCloseTo(112); // max(0, 146 - 1020/30)
  });

  it('reports fullyCovered and a zero minimum rate when the buffer exceeds all remaining hours', () => {
    const bigBufferThreshold = { level: 1, minValue: 100, maxValue: 145.99, rate: 25 };
    const r = calculateStayOnThreshold(bigBufferThreshold, 5000, 8, 2);
    expect(r.restableHours).toBeCloseTo(50); // 5000 / 100
    expect(r.fullyCovered).toBe(true); // 50h >= 16h remaining
    expect(r.restableDays).toBeCloseTo(2); // capped at remainingWorkingDays
    expect(r.minSustainableRate).toBe(0);
  });

  it('still returns restableHours when avgDailyHours is unknown, but leaves the rest null/false', () => {
    const t = { level: 1, minValue: 100, maxValue: 145.99, rate: 25 };
    const r = calculateStayOnThreshold(t, 500, null, 5);
    expect(r.restableHours).toBeCloseTo(5); // 500 / 100
    expect(r.restableDays).toBeNull();
    expect(r.fullyCovered).toBe(false);
    expect(r.minSustainableRate).toBeNull();
  });

  it('returns all nulls when there is no current threshold', () => {
    const r = calculateStayOnThreshold(null, 500, 8, 3);
    expect(r).toEqual({
      restableHours: null,
      restableDays: null,
      fullyCovered: false,
      minSustainableRate: null,
    });
  });

  it('returns null restableHours when the threshold minimum is zero', () => {
    const t = { level: 1, minValue: 0, maxValue: 99.99, rate: 25 };
    const r = calculateStayOnThreshold(t, 500, 8, 3);
    expect(r.restableHours).toBeNull();
  });
});

describe('calculatePushToNext', () => {
  it('computes the required rate, points needed, and potential earnings (per_hour) when achievable', () => {
    const r = calculatePushToNext({
      nextThreshold,
      pointsToNext: 300,
      avgDailyHours: 8,
      remainingWorkingDays: 3,
      paymentType: 'per_hour',
      totalHours: 100,
      totalValue: 15000,
    });
    // remainingWorkHours = 24; requiredRate = 156 + 300/24 = 168.5
    expect(r.achievable).toBe(true);
    expect(r.requiredRatePerHour).toBeCloseTo(168.5);
    expect(r.totalPointsNeeded).toBeCloseTo(4044); // 168.5 * 24
    expect(r.potentialMonthlyEarnings).toBeCloseTo(4092); // 33 * (100 + 24)
  });

  it('computes potential earnings for per_package payment type', () => {
    const r = calculatePushToNext({
      nextThreshold,
      pointsToNext: 300,
      avgDailyHours: 8,
      remainingWorkingDays: 3,
      paymentType: 'per_package',
      totalHours: 100,
      totalValue: 10000,
    });
    // totalPointsNeeded = 4044 (same math as above); earnings = 33 * (10000 + 4044)
    expect(r.potentialMonthlyEarnings).toBeCloseTo(463452);
  });

  it('is not achievable when the required rate exceeds the realistic cap', () => {
    const r = calculatePushToNext({
      nextThreshold,
      pointsToNext: 6000,
      avgDailyHours: 8,
      remainingWorkingDays: 3,
      paymentType: 'per_hour',
      totalHours: 100,
      totalValue: 15000,
    });
    // remainingWorkHours = 24; requiredRate = 156 + 6000/24 = 406 > 300
    expect(r.achievable).toBe(false);
    expect(r.totalPointsNeeded).toBeNull();
    expect(r.requiredRatePerHour).toBeNull();
    expect(r.potentialMonthlyEarnings).toBeNull();
    expect(REALISTIC_MAX_RATE_PER_HOUR).toBe(300);
  });

  it('is not achievable when there is no next threshold', () => {
    const r = calculatePushToNext({
      nextThreshold: null,
      pointsToNext: null,
      avgDailyHours: 8,
      remainingWorkingDays: 3,
      paymentType: 'per_hour',
      totalHours: 100,
      totalValue: 15000,
    });
    expect(r.achievable).toBe(false);
    expect(r.potentialMonthlyEarnings).toBeNull();
  });

  it('is not achievable when there are no remaining working days', () => {
    const r = calculatePushToNext({
      nextThreshold,
      pointsToNext: 300,
      avgDailyHours: 8,
      remainingWorkingDays: 0,
      paymentType: 'per_hour',
      totalHours: 100,
      totalValue: 15000,
    });
    expect(r.achievable).toBe(false);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run (from `client/`): `npm test -- projection`
Expected: FAIL — `Cannot find module './projection'`

- [ ] **Step 3: Implement `projection.ts`**

Create `client/lib/projection.ts`:

```ts
export const REALISTIC_MAX_RATE_PER_HOUR = 300;

export interface ThresholdSummary {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export interface StayOnThresholdProjection {
  restableHours: number | null;
  restableDays: number | null;
  /** true when restableHours alone covers all remaining working hours
   *  (the buffer is enough to coast to month end). */
  fullyCovered: boolean;
  minSustainableRate: number | null;
}

export function calculateStayOnThreshold(
  currentThreshold: ThresholdSummary | null,
  pointsBuffer: number | null,
  avgDailyHours: number | null,
  remainingWorkingDays: number,
): StayOnThresholdProjection {
  if (
    !currentThreshold ||
    pointsBuffer === null ||
    currentThreshold.minValue <= 0
  ) {
    return {
      restableHours: null,
      restableDays: null,
      fullyCovered: false,
      minSustainableRate: null,
    };
  }

  const restableHours = pointsBuffer / currentThreshold.minValue;

  let restableDays: number | null = null;
  let fullyCovered = false;
  let minSustainableRate: number | null = null;

  if (avgDailyHours && avgDailyHours > 0 && remainingWorkingDays > 0) {
    const remainingWorkHours = remainingWorkingDays * avgDailyHours;
    fullyCovered = restableHours >= remainingWorkHours;
    restableDays = round2(
      Math.min(restableHours / avgDailyHours, remainingWorkingDays),
    );
    minSustainableRate = round2(
      Math.max(0, currentThreshold.minValue - pointsBuffer / remainingWorkHours),
    );
  }

  return {
    restableHours: round2(restableHours),
    restableDays,
    fullyCovered,
    minSustainableRate,
  };
}

export interface PushToNextInput {
  nextThreshold: ThresholdSummary | null;
  pointsToNext: number | null;
  avgDailyHours: number | null;
  remainingWorkingDays: number;
  paymentType: 'per_hour' | 'per_package';
  totalHours: number;
  totalValue: number;
}

export interface PushToNextProjection {
  achievable: boolean;
  totalPointsNeeded: number | null;
  requiredRatePerHour: number | null;
  potentialMonthlyEarnings: number | null;
}

export function calculatePushToNext(
  input: PushToNextInput,
): PushToNextProjection {
  const {
    nextThreshold,
    pointsToNext,
    avgDailyHours,
    remainingWorkingDays,
    paymentType,
    totalHours,
    totalValue,
  } = input;

  const notAchievable: PushToNextProjection = {
    achievable: false,
    totalPointsNeeded: null,
    requiredRatePerHour: null,
    potentialMonthlyEarnings: null,
  };

  if (
    !nextThreshold ||
    pointsToNext === null ||
    !avgDailyHours ||
    avgDailyHours <= 0 ||
    remainingWorkingDays <= 0
  ) {
    return notAchievable;
  }

  const remainingWorkHours = remainingWorkingDays * avgDailyHours;
  const requiredRatePerHour =
    nextThreshold.minValue + pointsToNext / remainingWorkHours;

  if (requiredRatePerHour > REALISTIC_MAX_RATE_PER_HOUR) {
    return notAchievable;
  }

  const totalPointsNeeded = requiredRatePerHour * remainingWorkHours;
  const potentialMonthlyEarnings =
    paymentType === 'per_hour'
      ? nextThreshold.rate * (totalHours + remainingWorkHours)
      : nextThreshold.rate * (totalValue + totalPointsNeeded);

  return {
    achievable: true,
    totalPointsNeeded: round2(totalPointsNeeded),
    requiredRatePerHour: round2(requiredRatePerHour),
    potentialMonthlyEarnings: round2(potentialMonthlyEarnings),
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- projection`
Expected: PASS — all tests green

- [ ] **Step 5: Commit**

```bash
git add client/lib/projection.ts client/lib/projection.test.ts
git commit -m "feat(client): add stay-on-threshold and push-to-next projection math"
```

---

### Task 5: Client — update `WidgetData` type

**Files:**
- Modify: `client/lib/types.ts`

**Interfaces:**
- Produces: `WidgetData` mirrors the server shape from Task 1. Consumed by Task 6 and Task 7.

No test — type-only file, no runtime behavior.

- [ ] **Step 1: Update `WidgetData`**

In `client/lib/types.ts`, replace:

```ts
export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  avgDailyHours: number | null;
  pointsBuffer: number | null;
  pointsBufferPerHour: number | null;
  pointsToNext: number | null;
  estimatedUnitsToNext: number | null;
}
```

with:

```ts
export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  nextThreshold: ThresholdDef | null;
  productivity: number | null;
  paymentType: PaymentType;
  avgDailyHours: number | null;
  pointsBuffer: number | null;
  pointsBufferPerHour: number | null;
  pointsToNext: number | null;
}
```

- [ ] **Step 2: Commit**

```bash
git add client/lib/types.ts
git commit -m "feat(client): update WidgetData type to match server shape"
```

---

### Task 6: Client — extend the current-threshold widget

**Files:**
- Modify: `client/components/threshold-widget.tsx`

**Interfaces:**
- Consumes: `WidgetData` (Task 5), `calculateStayOnThreshold` (Task 4), `splitHoursMinutes` (Task 3).

No automated test (no component-test harness in this repo). Verified manually in Task 9.

- [ ] **Step 1: Rewrite the widget**

Replace the full content of `client/components/threshold-widget.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatHours, formatNumber, splitHoursMinutes } from '@/lib/format';
import { calculateStayOnThreshold } from '@/lib/projection';
import type { WidgetData } from '@/lib/types';

interface ThresholdWidgetProps {
  widgets: WidgetData;
}

export function ThresholdWidget({ widgets }: ThresholdWidgetProps) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  const { restableHours } = calculateStayOnThreshold(
    widgets.currentThreshold,
    widgets.pointsBuffer,
    null,
    0,
  );
  const restable =
    restableHours !== null ? splitHoursMinutes(restableHours) : null;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {t('currentThreshold')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {widgets.currentThreshold ? (
          <>
            <p className="text-2xl font-bold">
              {t('currentThresholdLevel', {
                value: widgets.currentThreshold.minValue,
                level: widgets.currentThreshold.level,
              })}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('currentRate')}: {formatNumber(widgets.currentThreshold.rate)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('exactProductivity')}: {formatNumber(widgets.productivity)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('pointsBuffer')}: {formatNumber(widgets.pointsBuffer)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('pointsBufferPerHour')}:{' '}
              {formatNumber(widgets.pointsBufferPerHour)}
            </p>
            {restable && (
              <p className="text-sm text-muted-foreground">
                {t('pointsBufferHours')}: {restable.hours}{' '}
                {tCommon('hours')} {restable.minutes} {tCommon('minutes')}
              </p>
            )}
          </>
        ) : (
          <p className="text-2xl font-bold">{t('noThreshold')}</p>
        )}
        {widgets.avgDailyHours !== null && (
          <p className="text-sm text-muted-foreground">
            {t('avgDailyHours')}: {formatHours(widgets.avgDailyHours)}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add client/components/threshold-widget.tsx
git commit -m "feat(client): show rate, exact productivity, and buffer-in-hours on threshold widget"
```

(Type-checking and i18n keys are verified once Task 8 adds the message catalog entries — `npx tsc --noEmit` will not flag missing i18n keys since they're not statically typed against the message catalog in this project.)

---

### Task 7: Client — rework the projection widget and wire it into the dashboard

**Files:**
- Modify: `client/components/buffer-widget.tsx`
- Modify: `client/app/[locale]/dashboard/page.tsx`

**Interfaces:**
- Consumes: `calculateStayOnThreshold`, `calculatePushToNext` (Task 4); `remainingWorkingDays`, `isInLastThreeDaysOfMonth` (Task 2); `WidgetData` (Task 5); `MonthlySummary` (existing, unchanged, from `client/lib/types.ts`).

No automated test. Verified manually in Task 9.

- [ ] **Step 1: Rewrite `buffer-widget.tsx`**

Replace the full content of `client/components/buffer-widget.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatCurrency, formatNumber } from '@/lib/format';
import { calculateStayOnThreshold, calculatePushToNext } from '@/lib/projection';
import type { MonthlySummary, WidgetData } from '@/lib/types';

interface BufferWidgetProps {
  widgets: WidgetData;
  monthly: MonthlySummary;
  remainingWorkingDays: number;
}

export function BufferWidget({
  widgets,
  monthly,
  remainingWorkingDays,
}: BufferWidgetProps) {
  const t = useTranslations('dashboard');

  const stay = calculateStayOnThreshold(
    widgets.currentThreshold,
    widgets.pointsBuffer,
    widgets.avgDailyHours,
    remainingWorkingDays,
  );

  const push = calculatePushToNext({
    nextThreshold: widgets.nextThreshold,
    pointsToNext: widgets.pointsToNext,
    avgDailyHours: widgets.avgDailyHours,
    remainingWorkingDays,
    paymentType: widgets.paymentType,
    totalHours: monthly.totalHours,
    totalValue: monthly.totalValue,
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {t('monthProjectionTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {t('remainingWorkingDays')}: {remainingWorkingDays}
        </p>

        {stay.fullyCovered ? (
          <p className="text-sm">{t('canRestFully')}</p>
        ) : (
          <div className="space-y-1">
            <p className="text-sm">
              {t('canRestDays', { days: formatNumber(stay.restableDays) })}
            </p>
            {stay.minSustainableRate !== null && (
              <p className="text-sm">
                {t('minSustainableRate', {
                  value: formatNumber(stay.minSustainableRate),
                })}
              </p>
            )}
          </div>
        )}

        {push.achievable && (
          <div className="space-y-1 border-t pt-2">
            <p className="text-sm font-semibold">{t('pushToNextTitle')}</p>
            <p className="text-sm">
              {t('pushToNextPoints', {
                points: formatNumber(push.totalPointsNeeded),
              })}
              {' — '}
              {t('pushToNextRate', {
                rate: formatNumber(push.requiredRatePerHour),
              })}
            </p>
            <p className="text-sm">
              {t('pushToNextEarnings', {
                amount: formatCurrency(push.potentialMonthlyEarnings ?? 0),
              })}
            </p>
          </div>
        )}

        <p className="text-xs text-muted-foreground">{t('last3DaysNote')}</p>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Wire it into the dashboard page**

In `client/app/[locale]/dashboard/page.tsx`, replace the import line:

```tsx
import { currentMonthString, isInLastSevenDaysOfMonth, shiftMonth } from '@/lib/month';
import type { MonthResponse } from '@/lib/types';
```

with:

```tsx
import { currentMonthString, isInLastThreeDaysOfMonth, remainingWorkingDays, shiftMonth } from '@/lib/month';
import type { MonthlySummary, MonthResponse } from '@/lib/types';
```

Replace the gating block (currently):

```tsx
  // Show the buffer widgets when the current real-world date falls in the
  // last 7 days of the *displayed* month (matches the spec's "last 7 days of
  // the month" rule for the points-buffer widgets).
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const isCurrentMonth = month === currentMonthString(today);
  const showBufferWidgets = isCurrentMonth && isInLastSevenDaysOfMonth(todayStr);
```

with:

```tsx
  // Show the projection widget when the current real-world date falls in
  // the last 3 days of the *displayed* month.
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const isCurrentMonth = month === currentMonthString(today);
  const showBufferWidgets = isCurrentMonth && isInLastThreeDaysOfMonth(todayStr);
  const remainingDays = remainingWorkingDays(todayStr);
```

Replace the widgets grid JSX (currently):

```tsx
      <div className="grid gap-4 md:grid-cols-2">
        <ThresholdWidget widgets={data?.widgets ?? EMPTY_WIDGETS} />
        {showBufferWidgets && (
          <BufferWidget widgets={data?.widgets ?? EMPTY_WIDGETS} />
        )}
      </div>
```

with:

```tsx
      <div className="grid gap-4 md:grid-cols-2">
        <ThresholdWidget widgets={data?.widgets ?? EMPTY_WIDGETS} />
        {showBufferWidgets && (
          <BufferWidget
            widgets={data?.widgets ?? EMPTY_WIDGETS}
            monthly={data?.monthly ?? EMPTY_MONTHLY}
            remainingWorkingDays={remainingDays}
          />
        )}
      </div>
```

Replace the `EMPTY_WIDGETS` constant at the bottom of the file (currently):

```tsx
const EMPTY_WIDGETS = {
  currentThreshold: null,
  avgDailyHours: null,
  pointsBuffer: null,
  pointsBufferPerHour: null,
  pointsToNext: null,
  estimatedUnitsToNext: null,
};
```

with:

```tsx
const EMPTY_WIDGETS = {
  currentThreshold: null,
  nextThreshold: null,
  productivity: null,
  paymentType: 'per_hour' as const,
  avgDailyHours: null,
  pointsBuffer: null,
  pointsBufferPerHour: null,
  pointsToNext: null,
};

const EMPTY_MONTHLY: MonthlySummary = {
  totalValue: 0,
  totalHours: 0,
  totalNightHours: 0,
  productivity: null,
  threshold: null,
  basePay: 0,
  nightBonus: 0,
  housingBonus: 0,
  total: 0,
};
```

- [ ] **Step 3: Verify the client type-checks**

Run (from `client/`): `npx tsc --noEmit`
Expected: no errors (Task 5 already aligned `WidgetData`; this step confirms `buffer-widget.tsx`, `threshold-widget.tsx`, and `dashboard/page.tsx` all agree on the shape)

- [ ] **Step 4: Commit**

```bash
git add client/components/buffer-widget.tsx "client/app/[locale]/dashboard/page.tsx"
git commit -m "feat(client): rework projection widget, gate at last 3 days of month"
```

---

### Task 8: i18n — new dashboard keys across 4 locales

**Files:**
- Modify: `client/messages/uk.json`
- Modify: `client/messages/en.json`
- Modify: `client/messages/pl.json`
- Modify: `client/messages/ro.json`

**Interfaces:** none — translation strings only.

- [ ] **Step 1: Update `uk.json`**

In the `common` section, add `"minutes": "хв",` right after `"hours": "год",`.

In the `dashboard` section, replace:

```json
    "pointsToNext": "Пунктів до наступного порогу",
    "estimatedUnitsToNext": "Орієнтовно одиниць до наступного порогу",
    "last7DaysNote": "Віджети запасу показуються в останні 7 днів місяця",
```

with:

```json
    "pointsToNext": "Пунктів до наступного порогу",
    "currentRate": "Ставка",
    "exactProductivity": "Видайність",
    "pointsBufferHours": "Запас у годинах",
    "monthProjectionTitle": "Прогноз до кінця місяця",
    "remainingWorkingDays": "Робочих днів лишилось",
    "canRestFully": "Можеш відпочивати до кінця місяця",
    "canRestDays": "Можна не працювати: {days} дн.",
    "minSustainableRate": "Мінімальна видайність на решту: {value}",
    "pushToNextTitle": "Піднажми!",
    "pushToNextPoints": "Треба закрити: {points} пунктів",
    "pushToNextRate": "{rate} пунктів/год",
    "pushToNextEarnings": "Заробиш за місяць: {amount}",
    "last3DaysNote": "Прогноз показується в останні 3 дні місяця",
```

- [ ] **Step 2: Update `en.json`**

In `common`, add `"minutes": "min",` after `"hours": "hr",` (or whatever the existing `hours` value is — match the surrounding style; keep the key name `minutes` exact).

In `dashboard`, replace:

```json
    "pointsToNext": "Points to next threshold",
    "estimatedUnitsToNext": "Estimated units to next threshold",
    "last7DaysNote": "Buffer widgets are shown during the last 7 days of the month",
```

with:

```json
    "pointsToNext": "Points to next threshold",
    "currentRate": "Rate",
    "exactProductivity": "Productivity",
    "pointsBufferHours": "Buffer in hours",
    "monthProjectionTitle": "End-of-month projection",
    "remainingWorkingDays": "Working days left",
    "canRestFully": "You can rest for the remainder of the month",
    "canRestDays": "You can skip: {days} day(s)",
    "minSustainableRate": "Minimum productivity for the rest: {value}",
    "pushToNextTitle": "Push harder!",
    "pushToNextPoints": "You need: {points} points",
    "pushToNextRate": "{rate} points/hour",
    "pushToNextEarnings": "You'd earn this month: {amount}",
    "last3DaysNote": "The projection is shown during the last 3 days of the month",
```

- [ ] **Step 3: Update `pl.json`**

In `common`, add `"minutes": "min",` after the existing `"hours"` key.

In `dashboard`, replace:

```json
    "pointsToNext": "Punktów do następnego progu",
    "estimatedUnitsToNext": "Orientacyjne jednostki do następnego progu",
    "last7DaysNote": "Widżety zapasu są widoczne w ostatnie 7 dni miesiąca",
```

with:

```json
    "pointsToNext": "Punktów do następnego progu",
    "currentRate": "Stawka",
    "exactProductivity": "Wydajność",
    "pointsBufferHours": "Zapas w godzinach",
    "monthProjectionTitle": "Prognoza do końca miesiąca",
    "remainingWorkingDays": "Pozostało dni roboczych",
    "canRestFully": "Możesz odpoczywać do końca miesiąca",
    "canRestDays": "Możesz nie pracować: {days} dni",
    "minSustainableRate": "Minimalna wydajność na resztę: {value}",
    "pushToNextTitle": "Dociśnij!",
    "pushToNextPoints": "Musisz zdobyć: {points} punktów",
    "pushToNextRate": "{rate} punktów/godz.",
    "pushToNextEarnings": "Zarobisz w tym miesiącu: {amount}",
    "last3DaysNote": "Prognoza jest widoczna w ostatnie 3 dni miesiąca",
```

(Read the file first to confirm the exact existing Polish text for `pointsToNext`/`estimatedUnitsToNext`/`last7DaysNote` before replacing — match verbatim, don't guess.)

- [ ] **Step 4: Update `ro.json`**

In `common`, add `"minutes": "min",` after the existing `"hours"` key.

In `dashboard`, replace the equivalent `pointsToNext`/`estimatedUnitsToNext`/`last7DaysNote` block with:

```json
    "pointsToNext": "Puncte până la pragul următor",
    "currentRate": "Tarif",
    "exactProductivity": "Productivitate",
    "pointsBufferHours": "Rezervă în ore",
    "monthProjectionTitle": "Prognoză până la sfârșitul lunii",
    "remainingWorkingDays": "Zile lucrătoare rămase",
    "canRestFully": "Poți să te odihnești până la sfârșitul lunii",
    "canRestDays": "Poți să nu lucrezi: {days} zile",
    "minSustainableRate": "Productivitate minimă pentru rest: {value}",
    "pushToNextTitle": "Mai mult efort!",
    "pushToNextPoints": "Trebuie să obții: {points} puncte",
    "pushToNextRate": "{rate} puncte/oră",
    "pushToNextEarnings": "Vei câștiga luna aceasta: {amount}",
    "last3DaysNote": "Prognoza este afișată în ultimele 3 zile ale lunii",
```

(Read the file first to confirm the exact existing `pointsToNext` value and keep it verbatim — only the keys after it change.)

- [ ] **Step 5: Validate all four files are well-formed JSON**

Run: `node -e "['uk','en','pl','ro'].forEach(l => JSON.parse(require('fs').readFileSync('client/messages/'+l+'.json','utf8')))"`
Expected: no output, exit code 0

- [ ] **Step 6: Commit**

```bash
git add client/messages/uk.json client/messages/en.json client/messages/pl.json client/messages/ro.json
git commit -m "feat(client): translate threshold/projection widget labels"
```

---

### Task 9: End-to-end manual verification

**Files:** none (verification only).

- [ ] **Step 1: Start the server and run a real scenario via the API**

Start the server (`server/`: `npm run start:dev`, note the colon). Register a test user, complete onboarding with a payment type and at least two thresholds (e.g. level 1 min 0–99.99 rate 25, level 2 min 100–199.99 rate 28), then log a few daily entries via `POST /entries` so `totalValue`/`hoursWorked` land inside level 1 with room below level 2's minimum.

- [ ] **Step 2: Confirm the new widget fields via `GET /entries?month=...`**

Confirm the JSON response's `widgets` object includes `productivity` (matches `totalValue/totalHours` for the logged entries), `nextThreshold` (level 2's definition), and `paymentType` (matches what was set in onboarding) — and does **not** include `estimatedUnitsToNext`.

- [ ] **Step 3: Verify in the browser**

Start the client (`client/`: `npm run dev`), log in, and open the dashboard for the current month. Confirm the "Поточний поріг" card shows the rate, exact productivity, and a buffer line in "X год Y хв" format. Set your system clock context aside — since the projection card only shows in the last 3 days of the real current month, either wait for that window or temporarily patch `isInLastThreeDaysOfMonth`/mock `Date` in a scratch script to confirm the card's content and math match a hand-computed example (e.g. the `1020`/`146` example from the spec).

- [ ] **Step 4: Confirm the "push to next" cutoff**

Using entries that would require an unrealistic (>300 pts/hour) pace to reach the next threshold in the remaining days, confirm the "Піднажми!" block does not render at all (not just hidden/empty).
