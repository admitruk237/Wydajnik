# Час зміни замість годин + житловий бонус на рівні акаунту — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the daily "hours worked / night hours / apply housing bonus" inputs with "shift start time / end time" inputs; the server derives worked hours and night hours (22:00–06:00 window) from the times, and the housing bonus becomes purely an account-level setting applied to every day that has a shift entry.

**Architecture:** A new pure function `computeShift(startTime, endTime)` in `server/src/entries/shift-time.util.ts` derives `hoursWorked`/`nightHours` from `HH:mm` strings at write time (`EntriesService.upsert`); the computed numbers are persisted as before, so `CalculationService` needs no changes for productivity/night-bonus math — only its housing-bonus branch drops the per-day flag. The client form swaps two number inputs + a checkbox for two `<input type="time">` fields.

**Tech Stack:** NestJS + TypeORM (Postgres, `synchronize: true`) + class-validator on the server; Next.js + react-hook-form + zod on the client. Server tests: Jest (`server`, run from that directory). Client: Vitest (pure-function libs only — no component test harness exists in this repo, so UI changes are verified manually).

## Global Constraints

- Night window is 22:00–06:00 (next day), treated as one continuous 8-hour block.
- A shift belongs to the calendar day it **starts** on, even if it ends after midnight.
- `startTime`/`endTime` are `HH:mm` 24-hour strings, validated server-side with `^([01]\d|2[0-3]):[0-5]\d$`.
- `startTime === endTime` is invalid (zero-length shift) — reject with `BadRequestException` server-side, and block submission client-side via zod `.refine`.
- Housing bonus (`UserSettings.housingBonusEnabled` / `housingBonusAmount` — already exist, account-level, untouched) applies to **every day with a shift entry**, no per-day opt-out.
- DB is dev-only with `synchronize: true` and existing data is not important — no migration script; just change the entity and let TypeORM resync.
- Spec reference: `docs/superpowers/specs/2026-07-12-shift-times-housing-bonus-design.md`.

---

### Task 1: Shift-time computation utility (server)

**Files:**
- Create: `server/src/entries/shift-time.util.ts`
- Test: `server/src/entries/shift-time.util.spec.ts`

**Interfaces:**
- Produces: `computeShift(startTime: string, endTime: string): { hoursWorked: number; nightHours: number }` — throws `BadRequestException` (from `@nestjs/common`) when `startTime === endTime`. Consumed by Task 4 (`EntriesService.upsert`).

- [ ] **Step 1: Write the failing tests**

Create `server/src/entries/shift-time.util.spec.ts`:

```ts
import { BadRequestException } from '@nestjs/common';
import { computeShift } from './shift-time.util';

describe('computeShift', () => {
  it('splits an overnight shift crossing midnight (16:00 -> 03:00)', () => {
    const r = computeShift('16:00', '03:00');
    expect(r.hoursWorked).toBe(11);
    expect(r.nightHours).toBe(5);
  });

  it('counts a shift fully inside the night window as all-night', () => {
    const r = computeShift('23:00', '05:00');
    expect(r.hoursWorked).toBe(6);
    expect(r.nightHours).toBe(6);
  });

  it('returns zero night hours for a shift entirely during the day', () => {
    const r = computeShift('08:00', '16:00');
    expect(r.hoursWorked).toBe(8);
    expect(r.nightHours).toBe(0);
  });

  it('caps night hours at the full 8-hour window for a long shift', () => {
    const r = computeShift('18:00', '09:00');
    expect(r.hoursWorked).toBe(15);
    expect(r.nightHours).toBe(8);
  });

  it('treats 22:00 -> 06:00 as exactly one full night shift', () => {
    const r = computeShift('22:00', '06:00');
    expect(r.hoursWorked).toBe(8);
    expect(r.nightHours).toBe(8);
  });

  it('throws when start and end time are equal', () => {
    expect(() => computeShift('08:00', '08:00')).toThrow(BadRequestException);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run (from `server/`): `npm test -- shift-time.util`
Expected: FAIL — `Cannot find module './shift-time.util'`

- [ ] **Step 3: Implement `computeShift`**

Create `server/src/entries/shift-time.util.ts`:

```ts
import { BadRequestException } from '@nestjs/common';

export interface ShiftResult {
  hoursWorked: number;
  nightHours: number;
}

const NIGHT_START_MIN = 22 * 60; // 22:00
const NIGHT_END_MIN = 30 * 60; // 06:00 next day, on the same timeline

function parseTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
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

  const overlapStart = Math.max(startMin, NIGHT_START_MIN);
  const overlapEnd = Math.min(shiftEndMin, NIGHT_END_MIN);
  const nightMin = Math.max(0, overlapEnd - overlapStart);

  return {
    hoursWorked: durationMin / 60,
    nightHours: nightMin / 60,
  };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- shift-time.util`
Expected: PASS — 6 tests green

- [ ] **Step 5: Commit**

```bash
git add server/src/entries/shift-time.util.ts server/src/entries/shift-time.util.spec.ts
git commit -m "feat(server): add computeShift utility for start/end time -> hours"
```

---

### Task 2: Drop per-day housing flag from calculation logic

**Files:**
- Modify: `server/src/calculation/calculation.types.ts`
- Modify: `server/src/calculation/calculation.service.ts`
- Modify: `server/src/calculation/calculation.service.spec.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: `DailyInput` (in `calculation.types.ts`) no longer has `housingApplies`. `CalculationService.calculateDaily`/`calculateMonthly` signatures unchanged (still take `DailyInput`/`DailyInput[]` + `CalcSettings`), but housing bonus now depends only on `settings.housingBonusEnabled`. Consumed by Task 4.

- [ ] **Step 1: Update the existing tests to the new (unconditional) housing-bonus behavior**

In `server/src/calculation/calculation.service.spec.ts`, replace the three `DailyInput` object literals that include `housingApplies` (they no longer have that field) and update the housing-bonus assertions. Replace the whole file content with:

```ts
import { CalculationService } from './calculation.service';
import { CalcSettings } from './calculation.types';

const thresholds = [
  { level: 1, minValue: 0, maxValue: 99.99, rate: 25 },
  { level: 2, minValue: 100, maxValue: 145.99, rate: 28 },
  { level: 3, minValue: 146, maxValue: 155.99, rate: 30 },
  { level: 4, minValue: 156, maxValue: 999, rate: 33 },
];

const perHour: CalcSettings = {
  paymentType: 'per_hour',
  nightBonusEnabled: true,
  nightBonusRate: 5,
  housingBonusEnabled: true,
  housingBonusAmount: 20,
  thresholds,
};

describe('CalculationService.findThreshold', () => {
  const svc = new CalculationService();

  it('finds the containing threshold', () => {
    expect(svc.findThreshold(155.55, thresholds)?.level).toBe(3);
  });

  it('clamps to highest when above all', () => {
    expect(svc.findThreshold(5000, thresholds)?.level).toBe(4);
  });

  it('returns null when below the lowest min', () => {
    const high = [{ level: 2, minValue: 100, maxValue: 200, rate: 28 }];
    expect(svc.findThreshold(50, high)).toBeNull();
  });
});

describe('CalculationService.calculateDaily', () => {
  const svc = new CalculationService();

  it('computes productivity, threshold, and per-hour earnings with bonuses', () => {
    const r = svc.calculateDaily(
      { totalValue: 1400, hoursWorked: 9, nightHours: 2 },
      perHour,
    );
    expect(r.productivity).toBeCloseTo(155.555, 2);
    expect(r.threshold?.level).toBe(3);
    expect(r.basePay).toBeCloseTo(270); // 30 * 9
    expect(r.nightBonus).toBeCloseTo(10); // 5 * 2
    expect(r.housingBonus).toBeCloseTo(20); // account-level toggle, no per-day flag
    expect(r.total).toBeCloseTo(300);
  });

  it('returns null productivity when hours are zero', () => {
    const r = svc.calculateDaily(
      { totalValue: 100, hoursWorked: 0, nightHours: 0 },
      perHour,
    );
    expect(r.productivity).toBeNull();
    expect(r.threshold).toBeNull();
    expect(r.total).toBe(0);
  });

  it('pays per package when paymentType is per_package', () => {
    const perPackage: CalcSettings = { ...perHour, paymentType: 'per_package' };
    const r = svc.calculateDaily(
      { totalValue: 1000, hoursWorked: 8, nightHours: 0 },
      perPackage,
    );
    // 1000/8 = 125 -> level 2 (rate 28)
    expect(r.threshold?.level).toBe(2);
    expect(r.basePay).toBeCloseTo(28000); // 28 * 1000 packages
  });

  it('pays no housing bonus when the account-level toggle is off', () => {
    const noHousing: CalcSettings = { ...perHour, housingBonusEnabled: false };
    const r = svc.calculateDaily(
      { totalValue: 1400, hoursWorked: 9, nightHours: 2 },
      noHousing,
    );
    expect(r.housingBonus).toBe(0);
  });
});

describe('CalculationService.calculateMonthly', () => {
  const svc = new CalculationService();

  it('recalculates from scratch using combined totals + summed bonuses', () => {
    const entries = [
      { totalValue: 1400, hoursWorked: 9, nightHours: 2 },
      { totalValue: 1600, hoursWorked: 9, nightHours: 0 },
    ];
    const r = svc.calculateMonthly(entries, perHour);
    // totals: value 3000, hours 18 -> productivity 166.67 -> level 4 rate 33
    expect(r.totalValue).toBe(3000);
    expect(r.totalHours).toBe(18);
    expect(r.productivity).toBeCloseTo(166.67, 1);
    expect(r.threshold?.level).toBe(4);
    expect(r.basePay).toBeCloseTo(594); // 33 * 18
    expect(r.nightBonus).toBeCloseTo(10); // 5 * 2
    expect(r.housingBonus).toBeCloseTo(40); // both days count now (2 * 20)
    expect(r.total).toBeCloseTo(644);
  });

  it('handles an empty month', () => {
    const r = svc.calculateMonthly([], perHour);
    expect(r.total).toBe(0);
    expect(r.threshold).toBeNull();
    expect(r.productivity).toBeNull();
  });
});

describe('CalculationService.calculateWidgets', () => {
  const svc = new CalculationService();

  it('computes buffer to current and points needed for next', () => {
    const entries = [
      { totalValue: 1400, hoursWorked: 9, nightHours: 0 },
      { totalValue: 1600, hoursWorked: 9, nightHours: 0 },
    ];
    const w = svc.calculateWidgets(entries, perHour);
    // productivity 166.67, current level 4 (min 156), next none -> nulls
    expect(w.currentThreshold?.level).toBe(4);
    expect(w.avgDailyHours).toBeCloseTo(9);
    // buffer = 3000 - 156*18 = 3000 - 2808 = 192
    expect(w.pointsBuffer).toBeCloseTo(192);
    expect(w.pointsBufferPerHour).toBeCloseTo(10.67, 1);
    expect(w.pointsToNext).toBeNull();
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run (from `server/`): `npm test -- calculation.service`
Expected: FAIL — `housingBonus` still gated on a `housingApplies` field that no longer exists in the literals (TypeScript compile error under ts-jest: object literal doesn't match `DailyInput`, since `DailyInput` still requires `housingApplies`).

- [ ] **Step 3: Remove `housingApplies` from `DailyInput` and the calculation logic**

In `server/src/calculation/calculation.types.ts`, change:

```ts
export interface DailyInput {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  housingApplies: boolean;
}
```

to:

```ts
export interface DailyInput {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
}
```

In `server/src/calculation/calculation.service.ts`, change the destructure and housing bonus lines in `calculateDaily` (currently lines 35 and 61-64):

```ts
    const { totalValue, hoursWorked, nightHours, housingApplies } = input;
```
to:
```ts
    const { totalValue, hoursWorked, nightHours } = input;
```

and:
```ts
    const housingBonus =
      settings.housingBonusEnabled && housingApplies
        ? settings.housingBonusAmount
        : 0;
```
to:
```ts
    const housingBonus = settings.housingBonusEnabled
      ? settings.housingBonusAmount
      : 0;
```

In `calculateMonthly` (currently lines 87-90):
```ts
    const housingBonus = settings.housingBonusEnabled
      ? entries.filter((e) => e.housingApplies).length *
        settings.housingBonusAmount
      : 0;
```
to:
```ts
    const housingBonus = settings.housingBonusEnabled
      ? entries.length * settings.housingBonusAmount
      : 0;
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- calculation.service`
Expected: PASS — all tests green

- [ ] **Step 5: Commit**

```bash
git add server/src/calculation/calculation.types.ts server/src/calculation/calculation.service.ts server/src/calculation/calculation.service.spec.ts
git commit -m "feat(server): housing bonus is account-level only, no per-day flag"
```

---

### Task 3: Entity and DTO — start/end time replace hours/night/housing fields

**Files:**
- Modify: `server/src/entries/daily-entry.entity.ts`
- Modify: `server/src/entries/dto/upsert-entry.dto.ts`

**Interfaces:**
- Produces: `DailyEntry` entity gains `startTime: string`, `endTime: string` columns, loses `housingApplies`; `hoursWorked`/`nightHours` stay as columns (now server-computed, not client-supplied). `UpsertEntryDto` gains `startTime`/`endTime` (validated `HH:mm`), loses `hoursWorked`/`nightHours`/`housingApplies`. Consumed by Task 4.

No dedicated test for this task — it's schema/DTO-shape only; Task 4's `EntriesService` tests exercise the full read/write path through these types (this codebase has no other DTO-level unit tests to follow as a pattern).

- [ ] **Step 1: Update the entity**

In `server/src/entries/daily-entry.entity.ts`, replace:

```ts
  @Column({ type: 'numeric', transformer: NumericTransformer })
  hoursWorked: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  nightHours: number;

  @Column({ default: false })
  housingApplies: boolean;
```

with:

```ts
  @Column({ type: 'time' })
  startTime: string;

  @Column({ type: 'time' })
  endTime: string;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  hoursWorked: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  nightHours: number;
```

- [ ] **Step 2: Update the DTO**

Replace the full content of `server/src/entries/dto/upsert-entry.dto.ts`:

```ts
import { IsDateString, IsNumber, Matches, Min } from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class UpsertEntryDto {
  @IsDateString()
  date: string;

  @IsNumber()
  @Min(0)
  totalValue: number;

  @Matches(TIME_PATTERN, { message: 'startTime must be in HH:mm format' })
  startTime: string;

  @Matches(TIME_PATTERN, { message: 'endTime must be in HH:mm format' })
  endTime: string;
}
```

- [ ] **Step 3: Compile check**

Run (from `server/`): `npx tsc --noEmit`
Expected: errors in `entries.service.ts` (still references `dto.hoursWorked`, `dto.nightHours`, `dto.housingApplies`, `row.housingApplies`) — this is expected; Task 4 fixes them. Confirm the errors are limited to `entries.service.ts` and `entries.service.spec.ts`.

- [ ] **Step 4: Commit**

```bash
git add server/src/entries/daily-entry.entity.ts server/src/entries/dto/upsert-entry.dto.ts
git commit -m "feat(server): entry entity/DTO use startTime/endTime, drop housingApplies"
```

---

### Task 4: Wire `computeShift` into `EntriesService`

**Files:**
- Modify: `server/src/entries/entries.service.ts`
- Modify: `server/src/entries/entries.service.spec.ts`

**Interfaces:**
- Consumes: `computeShift` from Task 1 (`./shift-time.util`); `DailyInput` (no `housingApplies`) from Task 2; `DailyEntry`/`UpsertEntryDto` (`startTime`/`endTime`, no `housingApplies`) from Task 3.
- Produces: `EntriesService.upsert(userId, dto)` now computes and persists `hoursWorked`/`nightHours` from `dto.startTime`/`dto.endTime`. `EntriesService.getMonth(userId, month)` day rows include `startTime`/`endTime` instead of `housingApplies`. Consumed by Task 5/6 (client) via the JSON shape over HTTP.

- [ ] **Step 1: Write the failing tests**

Replace the full content of `server/src/entries/entries.service.spec.ts`:

```ts
import { BadRequestException } from '@nestjs/common';
import { EntriesService } from './entries.service';
import { CalculationService } from '../calculation/calculation.service';

describe('EntriesService.getMonth', () => {
  const calc = new CalculationService();

  const settings = {
    paymentType: 'per_hour',
    nightBonusEnabled: true,
    nightBonusRate: 5,
    housingBonusEnabled: true,
    housingBonusAmount: 20,
    thresholds: [
      { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
      { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
      { level: 3, minValue: 156, maxValue: 999, rate: 33 },
    ],
  };

  const repo = {
    find: jest.fn().mockResolvedValue([
      { id: 'e1', date: '2026-06-01', totalValue: 1400, hoursWorked: 9, nightHours: 2, startTime: '20:00', endTime: '05:00' },
      { id: 'e2', date: '2026-06-02', totalValue: 1600, hoursWorked: 9, nightHours: 0, startTime: '08:00', endTime: '17:00' },
    ]),
  } as any;

  const settingsService = { getForUser: jest.fn().mockResolvedValue(settings) } as any;

  it('returns per-day results + monthly summary + widgets', async () => {
    const svc = new EntriesService(repo, calc, settingsService);
    const result = await svc.getMonth('u1', '2026-06');
    expect(result.days).toHaveLength(2);
    expect(result.days[0].result.threshold?.level).toBe(2);
    expect(result.days[0].startTime).toBe('20:00');
    expect(result.days[0].endTime).toBe('05:00');
    expect(result.monthly.threshold?.level).toBe(3);
    expect(result.widgets.currentThreshold?.level).toBe(3);
  });
});

describe('EntriesService.upsert', () => {
  const calc = new CalculationService();
  const settingsService = {} as any;

  it('derives and saves hoursWorked/nightHours from start/end time', async () => {
    const saved: any[] = [];
    const repo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;

    const svc = new EntriesService(repo, calc, settingsService);
    await svc.upsert('u1', {
      date: '2026-06-01',
      totalValue: 1400,
      startTime: '16:00',
      endTime: '03:00',
    } as any);

    expect(saved[0].startTime).toBe('16:00');
    expect(saved[0].endTime).toBe('03:00');
    expect(saved[0].hoursWorked).toBe(11);
    expect(saved[0].nightHours).toBe(5);
  });

  it('rejects a shift where start and end time are equal', async () => {
    const repo = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn(),
    } as any;
    const svc = new EntriesService(repo, calc, settingsService);

    await expect(
      svc.upsert('u1', {
        date: '2026-06-01',
        totalValue: 1400,
        startTime: '08:00',
        endTime: '08:00',
      } as any),
    ).rejects.toThrow(BadRequestException);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run (from `server/`): `npm test -- entries.service`
Expected: FAIL — `entries.service.ts` still reads `dto.hoursWorked`/`dto.nightHours`/`dto.housingApplies` (now `undefined`/missing on the DTO type) and `row.housingApplies` in `getMonth`.

- [ ] **Step 3: Update `EntriesService`**

Replace the full content of `server/src/entries/entries.service.ts`:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { DailyEntry } from './daily-entry.entity';
import { CalculationService } from '../calculation/calculation.service';
import { SettingsService } from '../settings/settings.service';
import { UpsertEntryDto } from './dto/upsert-entry.dto';
import { CalcSettings, DailyInput } from '../calculation/calculation.types';
import { computeShift } from './shift-time.util';

@Injectable()
export class EntriesService {
  constructor(
    @InjectRepository(DailyEntry)
    private readonly entries: Repository<DailyEntry>,
    private readonly calc: CalculationService,
    private readonly settings: SettingsService,
  ) {}

  private toCalcSettings(s: any): CalcSettings {
    return {
      paymentType: s.paymentType,
      nightBonusEnabled: s.nightBonusEnabled,
      nightBonusRate: Number(s.nightBonusRate),
      housingBonusEnabled: s.housingBonusEnabled,
      housingBonusAmount: Number(s.housingBonusAmount),
      thresholds: (s.thresholds ?? []).map((t: any) => ({
        level: t.level,
        minValue: Number(t.minValue),
        maxValue: Number(t.maxValue),
        rate: Number(t.rate),
      })),
    };
  }

  private toInput(e: DailyEntry): DailyInput {
    return {
      totalValue: Number(e.totalValue),
      hoursWorked: Number(e.hoursWorked),
      nightHours: Number(e.nightHours),
    };
  }

  async getMonth(userId: string, month: string) {
    const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
    const start = `${year}-${String(mon).padStart(2, '0')}-01`;
    const endDate = new Date(year, mon, 0).getDate();
    const end = `${year}-${String(mon).padStart(2, '0')}-${String(endDate).padStart(2, '0')}`;

    const rows = await this.entries.find({
      where: { user: { id: userId }, date: Between(start, end) },
      order: { date: 'ASC' },
    });

    const settings = this.toCalcSettings(
      await this.settings.getForUser(userId),
    );
    const inputs = rows.map((r) => this.toInput(r));

    return {
      days: rows.map((row) => ({
        id: row.id,
        date: row.date,
        totalValue: Number(row.totalValue),
        hoursWorked: Number(row.hoursWorked),
        nightHours: Number(row.nightHours),
        startTime: row.startTime,
        endTime: row.endTime,
        result: this.calc.calculateDaily(this.toInput(row), settings),
      })),
      monthly: this.calc.calculateMonthly(inputs, settings),
      widgets: this.calc.calculateWidgets(inputs, settings),
    };
  }

  async upsert(userId: string, dto: UpsertEntryDto) {
    const { hoursWorked, nightHours } = computeShift(
      dto.startTime,
      dto.endTime,
    );

    const existing = await this.entries.findOne({
      where: { user: { id: userId }, date: dto.date },
    });
    const entity =
      existing ??
      this.entries.create({ user: { id: userId } as any, date: dto.date });
    entity.totalValue = dto.totalValue;
    entity.startTime = dto.startTime;
    entity.endTime = dto.endTime;
    entity.hoursWorked = hoursWorked;
    entity.nightHours = nightHours;
    return this.entries.save(entity);
  }

  async remove(userId: string, id: string) {
    const entry = await this.entries.findOne({
      where: { id, user: { id: userId } },
    });
    if (!entry) throw new NotFoundException('Entry not found');
    await this.entries.remove(entry);
  }
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test -- entries.service`
Expected: PASS — all tests green

- [ ] **Step 5: Run the full server test suite**

Run (from `server/`): `npm test`
Expected: PASS — every spec file green (`auth.service.spec.ts`, `calculation.service.spec.ts`, `default-settings.spec.ts`, `entries.service.spec.ts`, `shift-time.util.spec.ts`)

- [ ] **Step 6: Commit**

```bash
git add server/src/entries/entries.service.ts server/src/entries/entries.service.spec.ts
git commit -m "feat(server): EntriesService derives hours from shift start/end time"
```

---

### Task 5: Client types and API DTO

**Files:**
- Modify: `client/lib/types.ts`

**Interfaces:**
- Produces: `DailyEntryRow` gains `startTime: string`, `endTime: string`, loses `housingApplies`; `hoursWorked`/`nightHours` stay (server-computed, read-only from the client's perspective). `UpsertEntryDto` gains `startTime: string`, `endTime: string`, loses `hoursWorked`, `nightHours`, `housingApplies`. Consumed by Task 6.

No test — this is a type-only file with no runtime behavior; TypeScript compilation of Task 6 is the check.

- [ ] **Step 1: Update `DailyEntryRow` and `UpsertEntryDto`**

In `client/lib/types.ts`, replace:

```ts
export interface DailyEntryRow {
  id: string;
  date: string;
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  housingApplies: boolean;
  result: DailyResult;
}
```

with:

```ts
export interface DailyEntryRow {
  id: string;
  date: string;
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  startTime: string;
  endTime: string;
  result: DailyResult;
}
```

and replace:

```ts
export interface UpsertEntryDto {
  date: string;
  totalValue: number;
  hoursWorked: number;
  nightHours?: number;
  housingApplies?: boolean;
}
```

with:

```ts
export interface UpsertEntryDto {
  date: string;
  totalValue: number;
  startTime: string;
  endTime: string;
}
```

- [ ] **Step 2: Commit**

```bash
git add client/lib/types.ts
git commit -m "feat(client): entry types use startTime/endTime, drop housingApplies"
```

---

### Task 6: Entry form UI — time inputs replace hours/night/housing fields

**Files:**
- Modify: `client/components/entry-form.tsx`

**Interfaces:**
- Consumes: `UpsertEntryDto`, `DailyEntryRow` from Task 5.

No automated test (this repo has no component-test harness — only pure-function libs under `client/lib/*.test.ts` are unit tested). Verify manually per Step 3 below.

- [ ] **Step 1: Rewrite the form**

Replace the full content of `client/components/entry-form.tsx`:

```tsx
'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { getMonth, upsertEntry } from '@/lib/api/entries';
import { currentMonthString } from '@/lib/month';
import { requiredNumber } from '@/lib/validation';
import type { ProductivityMeasure } from '@/lib/types';
import { useRouter } from '@/i18n/navigation';

interface EntryFormProps {
  date: string;
  productivityMeasure: ProductivityMeasure;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export function EntryForm({ date, productivityMeasure }: EntryFormProps) {
  const t = useTranslations('log');
  const tCommon = useTranslations('common');
  const tv = useTranslations('validation');
  const router = useRouter();

  const schema = z
    .object({
      date: z.string().min(1, tv('required')),
      totalValue: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
      startTime: z.string().regex(TIME_PATTERN, tv('required')),
      endTime: z.string().regex(TIME_PATTERN, tv('required')),
    })
    .refine((d) => d.startTime !== d.endTime, {
      message: tv('minLessThanMax'),
      path: ['endTime'],
    });

  // Use the INPUT type (strings for number fields) so RHF fields hold raw input values
  type FormInput = z.input<typeof schema>;
  // The OUTPUT type (numbers) is what the submit handler receives after zod parsing
  type FormOutput = z.output<typeof schema>;

  const form = useForm<FormInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      date,
      totalValue: '' as unknown as undefined,
      startTime: '',
      endTime: '',
    },
  });

  // Load existing entry for this date
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const month = date.slice(0, 7);
        const result = await getMonth(month);
        if (cancelled) return;
        const existing = result.days.find((day) => day.date === date);
        if (existing) {
          form.reset({
            date,
            totalValue: String(existing.totalValue) as unknown as undefined,
            startTime: existing.startTime,
            endTime: existing.endTime,
          });
        } else {
          form.reset({
            date,
            totalValue: '' as unknown as undefined,
            startTime: '',
            endTime: '',
          });
        }
      } catch {
        // silently ignore load errors
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [date, form]);

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

  async function onValid(raw: FormInput) {
    // After zod parsing the values are numbers
    const data = raw as unknown as FormOutput;

    const dto = {
      date,
      totalValue: data.totalValue,
      startTime: data.startTime,
      endTime: data.endTime,
    };

    // Optimistic toast
    toast.success(t('saveSuccess'));

    try {
      await upsertEntry(dto);
    } catch {
      toast.error(t('saveError'));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form className="flex flex-col gap-4" onSubmit={form.handleSubmit(onValid)}>
            <div className="space-y-1">
              <Label htmlFor="date">{t('date')}</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => {
                  if (e.target.value) {
                    router.replace(`/log?date=${e.target.value}`);
                  }
                }}
              />
            </div>

            <FormField
              control={form.control}
              name="totalValue"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormLabel>{totalValueLabel}</FormLabel>
                  <FormControl>
                    <Input
                      id="totalValue"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      {...field}
                      value={(field.value as string | undefined) ?? ''}
                      onChange={(e) => field.onChange(e.target.value)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="startTime"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormLabel>{t('startTime')}</FormLabel>
                  <FormControl>
                    <Input id="startTime" type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="endTime"
              render={({ field }) => (
                <FormItem className="space-y-1">
                  <FormLabel>{t('endTime')}</FormLabel>
                  <FormControl>
                    <Input id="endTime" type="time" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" disabled={form.formState.isSubmitting}>
              {t('saveButton')}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

export function defaultDate(): string {
  const now = new Date();
  return `${currentMonthString(now)}-${String(now.getDate()).padStart(2, '0')}`;
}
```

Note: `Checkbox` and `optionalNumber` imports are dropped since `housingApplies` and `nightHours` inputs no longer exist.

- [ ] **Step 2: Verify the client still type-checks**

Run (from `client/`): `npx tsc --noEmit`
Expected: no errors referencing `entry-form.tsx` (Task 7 still needs to add the `startTime`/`endTime` i18n keys before the app *runs* correctly, but this is a type check, not a runtime check, so it passes once `client/lib/types.ts` and this file agree — `t('startTime')` is not statically typed against the message catalog in this project, so it doesn't block the compiler).

- [ ] **Step 3: Commit**

```bash
git add client/components/entry-form.tsx
git commit -m "feat(client): entry form uses shift start/end time inputs"
```

---

### Task 7: i18n — swap hoursWorked/nightHours/housingApplies for startTime/endTime

**Files:**
- Modify: `client/messages/uk.json`
- Modify: `client/messages/en.json`
- Modify: `client/messages/pl.json`
- Modify: `client/messages/ro.json`

**Interfaces:** none — translation strings only.

- [ ] **Step 1: Update `uk.json`**

In the `log` section, replace:

```json
    "hoursWorked": "Відпрацьовані години",
    "nightHours": "Нічні години",
    "housingApplies": "Застосувати житловий бонус за цей день",
```

with:

```json
    "startTime": "Початок зміни",
    "endTime": "Кінець зміни",
```

- [ ] **Step 2: Update `en.json`**

In the `log` section, replace:

```json
    "hoursWorked": "Hours worked",
    "nightHours": "Night hours",
    "housingApplies": "Apply housing bonus for this day",
```

with:

```json
    "startTime": "Shift start",
    "endTime": "Shift end",
```

- [ ] **Step 3: Update `pl.json`**

In the `log` section, replace:

```json
    "hoursWorked": "Przepracowane godziny",
    "nightHours": "Godziny nocne",
    "housingApplies": "Zastosuj dodatek mieszkaniowy dla tego dnia",
```

with:

```json
    "startTime": "Początek zmiany",
    "endTime": "Koniec zmiany",
```

- [ ] **Step 4: Update `ro.json`**

In the `log` section, replace:

```json
    "hoursWorked": "Ore lucrate",
    "nightHours": "Ore de noapte",
    "housingApplies": "Aplică bonusul de cazare pentru această zi",
```

with:

```json
    "startTime": "Începutul turei",
    "endTime": "Sfârșitul turei",
```

- [ ] **Step 5: Validate all four files are well-formed JSON**

Run: `node -e "['uk','en','pl','ro'].forEach(l => JSON.parse(require('fs').readFileSync('client/messages/'+l+'.json','utf8')))"`
Expected: no output, exit code 0 (throws on invalid JSON)

- [ ] **Step 6: Commit**

```bash
git add client/messages/uk.json client/messages/en.json client/messages/pl.json client/messages/ro.json
git commit -m "feat(client): translate shift start/end time labels, drop old keys"
```

---

### Task 8: End-to-end manual verification

**Files:** none (verification only).

- [ ] **Step 1: Reset the dev database and start both apps**

The entity changed shape (`synchronize: true`, old data not important). From the repo root:

```bash
docker compose down -v
docker compose up -d db
```

Then start the server (`server/`: `npm run start dev`) and client (`client/`: `npm run dev`).

- [ ] **Step 2: Re-run onboarding and enable housing bonus**

Register a fresh account, complete onboarding, and in Profile enable `housingBonusEnabled` with a nonzero `housingBonusAmount` (this setting already existed before this change).

- [ ] **Step 3: Log an overnight shift and confirm the night-hours math**

On the "Записи" (log) page, enter start time `16:00`, end time `03:00`, and a `totalValue`. Save. Go to "Дашборд" for that month and confirm the row shows **11** in hours-derived context (via the "Нічні год." column showing **5**) and that the earnings total includes the housing bonus amount with no checkbox having been shown anywhere in the form.

- [ ] **Step 4: Confirm rejection of an invalid (zero-length) shift**

On the log page, set start time and end time to the same value (e.g. `08:00` / `08:00`) and try to save. Expected: client-side validation blocks submission (the form shows an error on the end-time field) before any request is sent.

- [ ] **Step 5: Confirm the active-nav highlight and date-switch from earlier work still function**

Navigate between Дашборд / Записи / Профіль and confirm the current page is highlighted; on the log page, change the date via the date input and confirm the form reloads (or clears) for that date.
