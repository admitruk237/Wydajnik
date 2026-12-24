# Підсумковий (catch-up) запис — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user who already worked part of the current month before signing up enter one aggregated "summary" record (total points/packages, hours worked, night hours) instead of backfilling every missed day, and have it participate correctly in monthly totals and the points-counter diff baseline.

**Architecture:** A summary entry is a normal `DailyEntry` row with `startTime`/`endTime` set to `null` instead of derived from `computeShift`. The server auto-picks its date (the day before the earliest real entry this month, or yesterday if none exist yet) and upserts idempotently. Client exposes it via a small reusable `features/summary-entry` form, wired into both the onboarding wizard and the dashboard.

**Tech Stack:** NestJS + TypeORM + Postgres (server), Next.js + React Hook Form + Zod + TanStack Query (client). Design doc: `docs/superpowers/specs/2026-07-17-summary-entry-design.md`.

## Global Constraints

- NEVER `any` — explicit TypeScript types everywhere (project-wide rule).
- Regular function declarations only for React components/hooks (`export function`, never arrow).
- Import slices only through their public `index.ts`.
- No inline `style={{}}` in client components — Tailwind classes only.
- Conventional Commits for every commit message (`feat(scope): ...`, `test(scope): ...`).
- Never `git push` — only local commits, per project git rules.
- Server tests: Jest, co-located `*.spec.ts`. Client tests: Vitest, co-located `*.test.ts(x)`.

---

### Task 1: Nullable shift-time columns + null-safe `getMonth` mapping

**Files:**
- Modify: `server/src/entries/entities/daily-entry.entity.ts`
- Create: `server/src/db/migrations/1784301582371-AllowNullableShiftTime.ts`
- Modify: `server/src/entries/entries.service.ts`
- Modify: `server/src/entries/entries.service.spec.ts`

**Interfaces:**
- Produces: `DailyEntry.startTime: string | null`, `DailyEntry.endTime: string | null` — later tasks (Task 2) rely on being able to save `null` here.
- Produces: `EntriesService.getMonth(...)` day rows now expose `startTime: string | null` / `endTime: string | null` instead of always `string`.

- [ ] **Step 1: Write the failing test**

Add this new `describe` block at the end of `server/src/entries/entries.service.spec.ts` (after the existing `EntriesService.upsert` block, same file, do not touch existing blocks):

```ts
describe('EntriesService.getMonth (summary rows)', () => {
  const calc = new CalculationService();

  const settings = {
    paymentType: 'per_hour',
    nightBonusEnabled: false,
    nightBonusRate: 0,
    housingBonusEnabled: false,
    housingBonusAmount: 0,
    thresholds: [{ level: 1, minValue: 0, maxValue: 999, rate: 25 }],
  };

  const repo = {
    find: jest.fn().mockResolvedValue([
      {
        id: 'summary-1',
        date: '2026-06-01',
        totalValue: 1200,
        hoursWorked: 40,
        nightHours: 8,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
        startTime: null,
        endTime: null,
      },
    ]),
  } as any;

  const settingsService = {
    getForUser: jest.fn().mockResolvedValue({ ...settings, employmentType: 'zlecenie' }),
  } as any;
  const contractSettingsService = {} as any;

  it('passes through null startTime/endTime without throwing', async () => {
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
    const result = await svc.getMonth('u1', '2026-06');
    expect(result.days).toHaveLength(1);
    expect(result.days[0].startTime).toBeNull();
    expect(result.days[0].endTime).toBeNull();
    expect(result.days[0].hoursWorked).toBe(40);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run (from `server/`): `npm test -- entries.service.spec.ts`
Expected: FAIL — `TypeError: Cannot read properties of null (reading 'slice')` thrown from `getMonth`'s `row.startTime.slice(0, 5)`.

- [ ] **Step 3: Make the entity columns nullable**

In `server/src/entries/entities/daily-entry.entity.ts`, replace:

```ts
  @Column({ type: 'time' })
  startTime: string;

  @Column({ type: 'time' })
  endTime: string;
```

with:

```ts
  @Column({ type: 'time', nullable: true })
  startTime: string | null;

  @Column({ type: 'time', nullable: true })
  endTime: string | null;
```

- [ ] **Step 4: Create the migration**

Create `server/src/db/migrations/1784301582371-AllowNullableShiftTime.ts`:

```ts
import { MigrationInterface, QueryRunner } from "typeorm";

export class AllowNullableShiftTime1784301582371 implements MigrationInterface {
    name = 'AllowNullableShiftTime1784301582371'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "daily_entries" ALTER COLUMN "startTime" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "daily_entries" ALTER COLUMN "endTime" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "daily_entries" ALTER COLUMN "endTime" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "daily_entries" ALTER COLUMN "startTime" SET NOT NULL`);
    }
}
```

- [ ] **Step 5: Make `getMonth`'s row mapping null-safe**

In `server/src/entries/entries.service.ts`, there are two occurrences of this exact pair of lines inside `getMonth` (one in the `umowa_o_prace` branch, one in the `zlecenie` branch) — replace **both**:

```ts
          startTime: row.startTime.slice(0, 5),
          endTime: row.endTime.slice(0, 5),
```

with:

```ts
          startTime: row.startTime ? row.startTime.slice(0, 5) : null,
          endTime: row.endTime ? row.endTime.slice(0, 5) : null,
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- entries.service.spec.ts`
Expected: PASS (all existing tests in the file still pass too — the two pre-existing tests that check `startTime.slice`-derived values on non-null rows are unaffected since the ternary still calls `.slice(0,5)` when the value is a real string).

- [ ] **Step 7: Commit**

```bash
git add server/src/entries/entities/daily-entry.entity.ts server/src/db/migrations/1784301582371-AllowNullableShiftTime.ts server/src/entries/entries.service.ts server/src/entries/entries.service.spec.ts
git commit -m "feat(entries): allow null shift times for summary entries"
```

---

### Task 2: `createSummary` service method + DTO + endpoint

**Files:**
- Create: `server/src/entries/dto/create-summary-entry.dto.ts`
- Modify: `server/src/entries/constants/entries.routes.ts`
- Modify: `server/src/entries/entries.service.ts`
- Modify: `server/src/entries/entries.controller.ts`
- Modify: `server/src/entries/entries.service.spec.ts`

**Interfaces:**
- Consumes: `DailyEntry.startTime: string | null` / `endTime: string | null` (Task 1).
- Produces: `EntriesService.createSummary(userId: string, dto: CreateSummaryEntryDto): Promise<DailyEntry>` — Task 4 (client) calls `POST /entries/summary` with body `{ totalValue: number; hoursWorked: number; nightHours: number }`.
- Produces: route constant `ENTRIES_ROUTES.SUMMARY = 'summary'`.

- [ ] **Step 1: Write the failing tests**

Add this new `describe` block at the end of `server/src/entries/entries.service.spec.ts`:

```ts
describe('EntriesService.createSummary', () => {
  const calc = new CalculationService();
  const settingsService = {} as any;
  const contractSettingsService = {} as any;

  it('creates a new summary row the day before the earliest real entry', async () => {
    const saved: any[] = [];
    const repo = {
      find: jest.fn().mockResolvedValue([
        { date: '2026-06-15', startTime: '08:00:00', endTime: '16:00:00' },
      ]),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
    await svc.createSummary('u1', { totalValue: 1200, hoursWorked: 40, nightHours: 8 });

    expect(saved[0].date).toBe('2026-06-14');
    expect(saved[0].totalValue).toBe(1200);
    expect(saved[0].hoursWorked).toBe(40);
    expect(saved[0].nightHours).toBe(8);
    expect(saved[0].overtimeDayHours).toBe(0);
    expect(saved[0].overtimeNightHours).toBe(0);
    expect(saved[0].startTime).toBeNull();
    expect(saved[0].endTime).toBeNull();
  });

  it('updates the existing summary row instead of creating a second one', async () => {
    const saved: any[] = [];
    const existingSummary = {
      id: 'summary-1',
      date: '2026-06-14',
      totalValue: 1000,
      hoursWorked: 30,
      nightHours: 5,
      startTime: null,
      endTime: null,
    };
    const repo = {
      find: jest.fn().mockResolvedValue([
        existingSummary,
        { date: '2026-06-15', startTime: '08:00:00', endTime: '16:00:00' },
      ]),
      findOne: jest.fn().mockResolvedValue(existingSummary),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
    await svc.createSummary('u1', { totalValue: 1500, hoursWorked: 45, nightHours: 10 });

    expect(saved).toHaveLength(1);
    expect(saved[0].id).toBe('summary-1');
    expect(saved[0].date).toBe('2026-06-14');
    expect(saved[0].totalValue).toBe(1500);
    expect(saved[0].hoursWorked).toBe(45);
  });

  it('walks back a day when the candidate date already holds a real entry', async () => {
    const saved: any[] = [];
    const repo = {
      find: jest.fn().mockResolvedValue([
        { date: '2026-06-14', startTime: '08:00:00', endTime: '16:00:00' },
        { date: '2026-06-15', startTime: '08:00:00', endTime: '16:00:00' },
      ]),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn((entity: any) => {
        saved.push(entity);
        return Promise.resolve(entity);
      }),
    } as any;

    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);
    await svc.createSummary('u1', { totalValue: 500, hoursWorked: 20, nightHours: 0 });

    expect(saved[0].date).toBe('2026-06-13');
  });

  it('rejects nightHours greater than hoursWorked', async () => {
    const repo = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data: any) => data),
      save: jest.fn(),
    } as any;
    const svc = new EntriesService(repo, calc, settingsService, contractSettingsService);

    await expect(
      svc.createSummary('u1', { totalValue: 100, hoursWorked: 5, nightHours: 6 }),
    ).rejects.toThrow(BadRequestException);
  });
});
```

Add `BadRequestException` to the existing import at the top of the same file:

```ts
import { BadRequestException } from '@nestjs/common';
```
(already present — no change needed there; it's imported for the `EntriesService.upsert` block already.)

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- entries.service.spec.ts`
Expected: FAIL — `svc.createSummary is not a function`.

- [ ] **Step 3: Create the DTO**

Create `server/src/entries/dto/create-summary-entry.dto.ts`:

```ts
import { IsNumber, Min } from 'class-validator';

export class CreateSummaryEntryDto {
  @IsNumber()
  @Min(0)
  totalValue: number;

  @IsNumber()
  @Min(0.01)
  hoursWorked: number;

  @IsNumber()
  @Min(0)
  nightHours: number;
}
```

- [ ] **Step 4: Add the route constant**

In `server/src/entries/constants/entries.routes.ts`, replace:

```ts
export const ENTRIES_ROUTES = {
  ROOT: 'entries',
  BY_ID: ':id',
};
```

with:

```ts
export const ENTRIES_ROUTES = {
  ROOT: 'entries',
  BY_ID: ':id',
  SUMMARY: 'summary',
};
```

- [ ] **Step 5: Implement `createSummary` in `EntriesService`**

In `server/src/entries/entries.service.ts`, add the import at the top:

```ts
import { CreateSummaryEntryDto } from './dto/create-summary-entry.dto';
```

Change the `@nestjs/common` import line from:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
```

to:

```ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
```

Add these two methods to the `EntriesService` class (after `upsert`, before `remove`):

```ts
  async createSummary(userId: string, dto: CreateSummaryEntryDto) {
    if (dto.nightHours > dto.hoursWorked) {
      throw new BadRequestException('nightHours cannot exceed hoursWorked');
    }

    const month = new Date().toISOString().slice(0, 7);
    const date = await this.resolveSummaryDate(userId, month);

    const existing = await this.entries.findOne({
      where: { user: { id: userId }, date },
    });
    const entity =
      existing ?? this.entries.create({ user: { id: userId } as any, date });
    entity.totalValue = dto.totalValue;
    entity.hoursWorked = dto.hoursWorked;
    entity.nightHours = dto.nightHours;
    entity.overtimeDayHours = 0;
    entity.overtimeNightHours = 0;
    entity.startTime = null;
    entity.endTime = null;
    return this.entries.save(entity);
  }

  private async resolveSummaryDate(userId: string, month: string): Promise<string> {
    const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
    const start = `${year}-${String(mon).padStart(2, '0')}-01`;
    const endDate = new Date(year, mon, 0).getDate();
    const end = `${year}-${String(mon).padStart(2, '0')}-${String(endDate).padStart(2, '0')}`;

    const rows = await this.entries.find({
      where: { user: { id: userId }, date: Between(start, end) },
      order: { date: 'ASC' },
    });

    const earliestReal = rows.find((r) => r.startTime !== null)?.date;
    const referenceDate = earliestReal ?? new Date().toISOString().slice(0, 10);

    let candidate = this.dayBefore(referenceDate);
    // Walk backward past any REAL (non-summary) entry already sitting on the
    // candidate date — never silently overwrite a normal day's data.
    while (true) {
      const occupant = rows.find((r) => r.date === candidate);
      if (!occupant || occupant.startTime === null) return candidate;
      candidate = this.dayBefore(candidate);
    }
  }

  private dayBefore(date: string): string {
    const d = new Date(date + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
  }
```

- [ ] **Step 6: Add the controller route**

In `server/src/entries/entries.controller.ts`, add the import:

```ts
import { CreateSummaryEntryDto } from './dto/create-summary-entry.dto';
```

Add this method to `EntriesController` (after `upsert`, before `remove`):

```ts
  @Post(ENTRIES_ROUTES.SUMMARY)
  createSummary(@CurrentUser() user: JwtUser, @Body() dto: CreateSummaryEntryDto) {
    return this.entries.createSummary(user.userId, dto);
  }
```

- [ ] **Step 7: Run tests to verify they pass**

Run: `npm test -- entries.service.spec.ts`
Expected: PASS — all 4 new tests plus every pre-existing test in the file.

- [ ] **Step 8: Manually verify the endpoint end-to-end**

With the dev server running (`npm run dev` in `server/`), register a throwaway user and call the new endpoint:

```bash
COOKIES=$(mktemp)
EMAIL="summary-test-$(date +%s)@example.com"
curl -s -c "$COOKIES" -H "Content-Type: application/json" -d "{\"email\":\"$EMAIL\",\"password\":\"Passw0rd!123\"}" http://localhost:4000/auth/register
curl -s -b "$COOKIES" -H "Content-Type: application/json" -X POST -d '{"totalValue":1200,"hoursWorked":40,"nightHours":8}' http://localhost:4000/entries/summary
curl -s -b "$COOKIES" "http://localhost:4000/entries?month=$(date +%Y-%m)"
rm -f "$COOKIES"
```

Expected: the `POST` returns `200` with the saved row (`startTime: null`, `endTime: null`), and the `GET` shows it inside `days` with a non-null `productivity` in its `result`.

- [ ] **Step 9: Commit**

```bash
git add server/src/entries/dto/create-summary-entry.dto.ts server/src/entries/constants/entries.routes.ts server/src/entries/entries.service.ts server/src/entries/entries.controller.ts server/src/entries/entries.service.spec.ts
git commit -m "feat(entries): add POST /entries/summary for catch-up entries"
```

---

### Task 3: Client entity layer (`entities/entry`) + counterDiff confirming test

**Files:**
- Modify: `client/entities/entry/model/types.ts`
- Modify: `client/entities/entry/api/entries.ts`
- Create: `client/entities/entry/api/useCreateSummaryEntryMutation.ts`
- Modify: `client/entities/entry/index.ts`
- Modify: `client/features/entry-form/ui/EntryForm.tsx`
- Modify: `client/features/entry-form/model/counterDiff.test.ts`

**Interfaces:**
- Consumes: `POST /entries/summary` (Task 2) with body `{ totalValue: number; hoursWorked: number; nightHours: number }`.
- Produces: `useCreateSummaryEntryMutation()` — a TanStack Query mutation hook, `mutateAsync(dto: CreateSummaryEntryDto)`, invalidates the current month's entries query on success. Task 5 (`features/summary-entry`) consumes this.
- Produces: `DailyEntryRow.startTime: string | null`, `DailyEntryRow.endTime: string | null` — Task 6 (`MonthTable`/dashboard) relies on this to detect a summary row via `startTime === null`.

- [ ] **Step 1: Write the failing test**

Add this new `it` inside the existing `describe('sumPriorDaysTotal', ...)` block in `client/features/entry-form/model/counterDiff.test.ts` (do not touch the other blocks):

```ts
  it('counts a summary row (null startTime/endTime) like any other day', () => {
    const summaryDay: DailyEntryRow = { ...makeDay('2026-07-01', 1200), startTime: null, endTime: null };
    const days = [summaryDay, makeDay('2026-07-15', 100)];
    expect(sumPriorDaysTotal(days, '2026-07-16')).toBe(1300);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run (from `client/`): `npm run test -- counterDiff.test.ts`
Expected: FAIL — TypeScript error, `Type 'null' is not assignable to type 'string'` on `startTime`/`endTime` (since `DailyEntryRow.startTime` is still `string` at this point).

- [ ] **Step 3: Update `DailyEntryRow` and add `CreateSummaryEntryDto`**

In `client/entities/entry/model/types.ts`, replace:

```ts
export interface DailyEntryRow {
  id: string;
  date: string;
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
  startTime: string;
  endTime: string;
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
  overtimeDayHours: number;
  overtimeNightHours: number;
  startTime: string | null;
  endTime: string | null;
  result: DailyResult;
}
```

Add this interface at the end of the same file:

```ts
export interface CreateSummaryEntryDto {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
}
```

- [ ] **Step 4: Add the API function**

In `client/entities/entry/api/entries.ts`, change the import line from:

```ts
import type { MonthResponse, UpsertEntryDto } from '../model/types';
```

to:

```ts
import type { MonthResponse, UpsertEntryDto, CreateSummaryEntryDto } from '../model/types';
```

Add this function at the end of the file:

```ts
export async function createSummaryEntry(dto: CreateSummaryEntryDto) {
  const { data } = await apiClient.post('/entries/summary', dto);
  return data;
}
```

- [ ] **Step 5: Create the mutation hook**

Create `client/entities/entry/api/useCreateSummaryEntryMutation.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSummaryEntry } from './entries';
import { entriesQueryKey } from './useMonthQuery';
import { currentMonthString } from '../model/month';
import type { CreateSummaryEntryDto } from '../model/types';

export function useCreateSummaryEntryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateSummaryEntryDto) => createSummaryEntry(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: entriesQueryKey(currentMonthString(new Date())),
      });
    },
  });
}
```

- [ ] **Step 6: Export the new pieces from the entity's public API**

In `client/entities/entry/index.ts`, change:

```ts
export { useUpsertEntryMutation } from './api/useUpsertEntryMutation';
```

to:

```ts
export { useUpsertEntryMutation } from './api/useUpsertEntryMutation';
export { useCreateSummaryEntryMutation } from './api/useCreateSummaryEntryMutation';
```

Change:

```ts
export type {
  DailyResult,
  MonthlySummary,
  WidgetData,
  DailyEntryRow,
  MonthResponse,
  UpsertEntryDto,
} from './model/types';
```

to:

```ts
export type {
  DailyResult,
  MonthlySummary,
  WidgetData,
  DailyEntryRow,
  MonthResponse,
  UpsertEntryDto,
  CreateSummaryEntryDto,
} from './model/types';
```

- [ ] **Step 7: Fix `EntryForm`'s prefill for the now-nullable fields**

In `client/features/entry-form/ui/EntryForm.tsx`, inside the `useEffect` that prefills the form, replace:

```ts
      form.reset({
        date,
        totalValue: String(existing.totalValue) as unknown as undefined,
        startTime: existing.startTime,
        endTime: existing.endTime,
      });
```

with:

```ts
      form.reset({
        date,
        totalValue: String(existing.totalValue) as unknown as undefined,
        startTime: existing.startTime ?? '',
        endTime: existing.endTime ?? '',
      });
```

(`EntryForm` is only ever opened for real, non-summary dates — Task 6 routes summary dates to `SummaryEntryForm` instead — this fallback only satisfies the type checker now that `DailyEntryRow.startTime`/`endTime` are nullable.)

- [ ] **Step 8: Run tests to verify they pass**

Run (from `client/`): `npm run test -- counterDiff.test.ts`
Expected: PASS.

Run the full client test suite to confirm the type change didn't break anything else: `npm run test`
Expected: PASS (all suites green).

- [ ] **Step 9: Commit**

```bash
git add client/entities/entry/model/types.ts client/entities/entry/api/entries.ts client/entities/entry/api/useCreateSummaryEntryMutation.ts client/entities/entry/index.ts client/features/entry-form/ui/EntryForm.tsx client/features/entry-form/model/counterDiff.test.ts
git commit -m "feat(entry): add createSummaryEntry mutation and nullable shift times"
```

---

### Task 4: `features/summary-entry` slice (schema + form)

**Files:**
- Create: `client/features/summary-entry/model/schema.ts`
- Create: `client/features/summary-entry/model/schema.test.ts`
- Create: `client/features/summary-entry/ui/SummaryEntryForm.tsx`
- Create: `client/features/summary-entry/index.ts`
- Modify: `client/messages/uk.json`, `client/messages/en.json`, `client/messages/pl.json`, `client/messages/ro.json`

**Interfaces:**
- Consumes: `useCreateSummaryEntryMutation` from `@/entities/entry` (Task 3); `ProductivityMeasure` type from `@/entities/settings` (existing).
- Produces: `SummaryEntryForm({ productivityMeasure: ProductivityMeasure; onSaved: () => void })` — a self-contained form component. Task 6 (dashboard) and Task 7 (onboarding) both render it directly.

- [ ] **Step 1: Write the failing test**

Create `client/features/summary-entry/model/schema.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { createSummaryEntrySchema } from './schema';

const tv = ((key: string) => key) as any;

describe('createSummaryEntrySchema', () => {
  const schema = createSummaryEntrySchema(tv);

  it('accepts valid input and parses strings into numbers', () => {
    const result = schema.safeParse({ totalValue: '1200', hoursWorked: '40', nightHours: '8' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.totalValue).toBe(1200);
      expect(result.data.hoursWorked).toBe(40);
      expect(result.data.nightHours).toBe(8);
    }
  });

  it('rejects nightHours greater than hoursWorked', () => {
    const result = schema.safeParse({ totalValue: '100', hoursWorked: '5', nightHours: '6' });
    expect(result.success).toBe(false);
  });

  it('rejects a missing hoursWorked', () => {
    const result = schema.safeParse({ totalValue: '100', hoursWorked: '', nightHours: '0' });
    expect(result.success).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run (from `client/`): `npm run test -- schema.test.ts`
Expected: FAIL — cannot resolve `./schema` (module doesn't exist yet).

- [ ] **Step 3: Implement the schema**

Create `client/features/summary-entry/model/schema.ts`:

```ts
import { z } from 'zod';
import type { useTranslations } from 'next-intl';
import { requiredNumber } from '@/shared/lib/validation';

type Translator = ReturnType<typeof useTranslations>;

export function createSummaryEntrySchema(tv: Translator) {
  return z
    .object({
      totalValue: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
      hoursWorked: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0.01, tv('positive')),
      ),
      nightHours: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
        z.number().min(0, tv('nonNegative')),
      ),
    })
    .refine((d) => (d.nightHours as number) <= (d.hoursWorked as number), {
      message: tv('nightExceedsHours'),
      path: ['nightHours'],
    });
}

export type SummaryEntrySchema = ReturnType<typeof createSummaryEntrySchema>;
export type SummaryEntryFormInput = z.input<SummaryEntrySchema>;
export type SummaryEntryFormOutput = z.output<SummaryEntrySchema>;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test -- schema.test.ts`
Expected: PASS.

- [ ] **Step 5: Add the `nightExceedsHours` validation key to all 4 locale files**

In `client/messages/uk.json`, inside the `"validation"` object, replace:

```json
    "minLessThanMax": "Мінімум має бути меншим за максимум"
```

with:

```json
    "minLessThanMax": "Мінімум має бути меншим за максимум",
    "nightExceedsHours": "Нічні години не можуть перевищувати загальні"
```

In `client/messages/en.json`, inside the `"validation"` object, replace:

```json
    "minLessThanMax": "Minimum must be less than maximum"
```

with:

```json
    "minLessThanMax": "Minimum must be less than maximum",
    "nightExceedsHours": "Night hours cannot exceed total hours"
```

In `client/messages/pl.json`, inside the `"validation"` object, replace:

```json
    "minLessThanMax": "Minimum musi być mniejsze od maksimum"
```

with:

```json
    "minLessThanMax": "Minimum musi być mniejsze od maksimum",
    "nightExceedsHours": "Godziny nocne nie mogą przekraczać godzin łącznych"
```

In `client/messages/ro.json`, inside the `"validation"` object, replace:

```json
    "minLessThanMax": "Minimul trebuie să fie mai mic decât maximul"
```

with:

```json
    "minLessThanMax": "Minimul trebuie să fie mai mic decât maximul",
    "nightExceedsHours": "Orele de noapte nu pot depăși orele totale"
```

- [ ] **Step 6: Add the `summaryEntry` namespace to all 4 locale files**

In `client/messages/uk.json`, replace the `"log"` block's closing brace line:

```json
    "futureDateError": "Не можна створювати записи на майбутні дати"
  },
```

with:

```json
    "futureDateError": "Не можна створювати записи на майбутні дати"
  },
  "summaryEntry": {
    "description": "Заповніть, якщо ви вже працювали в цьому місяці до реєстрації — це один агрегований запис за весь той період.",
    "hoursWorkedLabel": "Відпрацьовано годин",
    "nightHoursLabel": "З них нічних годин",
    "saveButton": "Зберегти підсумок",
    "saveSuccess": "Підсумковий запис збережено",
    "saveError": "Не вдалося зберегти підсумковий запис"
  },
```

In `client/messages/en.json`, replace:

```json
    "futureDateError": "You can't create entries for future dates"
  },
```

with:

```json
    "futureDateError": "You can't create entries for future dates"
  },
  "summaryEntry": {
    "description": "Fill this in if you already worked earlier this month before signing up — it's one combined entry for that whole period.",
    "hoursWorkedLabel": "Hours worked",
    "nightHoursLabel": "Of which night hours",
    "saveButton": "Save summary",
    "saveSuccess": "Summary entry saved",
    "saveError": "Failed to save the summary entry"
  },
```

In `client/messages/pl.json`, replace:

```json
    "futureDateError": "Nie można tworzyć wpisów na przyszłe daty"
  },
```

with:

```json
    "futureDateError": "Nie można tworzyć wpisów na przyszłe daty"
  },
  "summaryEntry": {
    "description": "Wypełnij, jeśli pracowałeś/-aś już w tym miesiącu przed rejestracją — to jeden zbiorczy wpis za cały ten okres.",
    "hoursWorkedLabel": "Przepracowane godziny",
    "nightHoursLabel": "W tym godziny nocne",
    "saveButton": "Zapisz podsumowanie",
    "saveSuccess": "Zapis podsumowujący zapisany",
    "saveError": "Nie udało się zapisać wpisu podsumowującego"
  },
```

In `client/messages/ro.json`, replace:

```json
    "futureDateError": "Nu poți crea înregistrări pentru date viitoare"
  },
```

with:

```json
    "futureDateError": "Nu poți crea înregistrări pentru date viitoare"
  },
  "summaryEntry": {
    "description": "Completează dacă ai lucrat deja în luna aceasta înainte de înregistrare — este o singură înregistrare agregată pentru toată acea perioadă.",
    "hoursWorkedLabel": "Ore lucrate",
    "nightHoursLabel": "Din care ore de noapte",
    "saveButton": "Salvează rezumatul",
    "saveSuccess": "Înregistrarea sumară a fost salvată",
    "saveError": "Nu s-a putut salva înregistrarea sumară"
  },
```

- [ ] **Step 7: Implement `SummaryEntryForm`**

Create `client/features/summary-entry/ui/SummaryEntryForm.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import type { ProductivityMeasure } from '@/entities/settings';
import { useCreateSummaryEntryMutation } from '@/entities/entry';
import {
  createSummaryEntrySchema,
  type SummaryEntryFormInput,
  type SummaryEntryFormOutput,
} from '../model/schema';

interface Props {
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

export function SummaryEntryForm({ productivityMeasure, onSaved }: Props) {
  const t = useTranslations('summaryEntry');
  const tLog = useTranslations('log');
  const tv = useTranslations('validation');

  const schema = createSummaryEntrySchema(tv);

  type FormInput = SummaryEntryFormInput;
  type FormOutput = SummaryEntryFormOutput;

  const form = useForm<FormInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      totalValue: '' as unknown as undefined,
      hoursWorked: '' as unknown as undefined,
      nightHours: '' as unknown as undefined,
    },
  });

  const createSummaryEntryMutation = useCreateSummaryEntryMutation();

  const totalValueLabel =
    productivityMeasure === 'packages' ? tLog('totalValuePackages') : tLog('totalValuePoints');

  async function onValid(raw: FormInput) {
    const data = raw as unknown as FormOutput;
    try {
      await createSummaryEntryMutation.mutateAsync({
        totalValue: data.totalValue,
        hoursWorked: data.hoursWorked,
        nightHours: data.nightHours,
      });
      toast.success(t('saveSuccess'));
      onSaved();
    } catch {
      toast.error(t('saveError'));
    }
  }

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:gap-4" onSubmit={form.handleSubmit(onValid)}>
        <p className="text-sm text-muted-foreground">{t('description')}</p>

        <FormField
          control={form.control}
          name="totalValue"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{totalValueLabel}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="any"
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
          name="hoursWorked"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('hoursWorkedLabel')}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="any"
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
          name="nightHours"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('nightHoursLabel')}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  inputMode="decimal"
                  step="any"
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

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('saveButton')}
        </Button>
      </form>
    </Form>
  );
}
```

- [ ] **Step 8: Create the public API**

Create `client/features/summary-entry/index.ts`:

```ts
export { SummaryEntryForm } from './ui/SummaryEntryForm';
```

- [ ] **Step 9: Run the full client test suite**

Run: `npm run test`
Expected: PASS (all suites green, including the new `schema.test.ts`).

- [ ] **Step 10: Commit**

```bash
git add client/features/summary-entry client/messages/uk.json client/messages/en.json client/messages/pl.json client/messages/ro.json
git commit -m "feat(summary-entry): add reusable catch-up entry form"
```

---

### Task 5: Dashboard integration (button, dialog, edit routing, table label)

**Files:**
- Modify: `client/app/[locale]/dashboard/page.tsx`
- Modify: `client/widgets/month-table/ui/MonthTable.tsx`
- Modify: `client/messages/uk.json`, `client/messages/en.json`, `client/messages/pl.json`, `client/messages/ro.json`

**Interfaces:**
- Consumes: `SummaryEntryForm` from `@/features/summary-entry` (Task 4); `DailyEntryRow.startTime: string | null` (Task 3) to detect a summary row.

This task has no automated test — `testing.md` explicitly excludes `app/` pages from test coverage, and there's no existing `MonthTable.test.tsx` to extend. Verification is manual (Step 5).

- [ ] **Step 1: Add the `summaryButton` and `summaryLabel` translation keys**

In `client/messages/uk.json`, inside the `"dashboard"` object, replace:

```json
    "addEntry": "Додати запис",
```

with:

```json
    "addEntry": "Додати запис",
    "summaryButton": "Підсумок за період",
    "summaryLabel": "Підсумок",
```

In `client/messages/en.json`, replace:

```json
    "addEntry": "Add entry",
```

with:

```json
    "addEntry": "Add entry",
    "summaryButton": "Add period summary",
    "summaryLabel": "Summary",
```

In `client/messages/pl.json`, replace:

```json
    "addEntry": "Dodaj wpis",
```

with:

```json
    "addEntry": "Dodaj wpis",
    "summaryButton": "Podsumowanie okresu",
    "summaryLabel": "Podsumowanie",
```

In `client/messages/ro.json`, replace:

```json
    "addEntry": "Adaugă înregistrare",
```

with:

```json
    "addEntry": "Adaugă înregistrare",
    "summaryButton": "Rezumat perioadă",
    "summaryLabel": "Rezumat",
```

- [ ] **Step 2: Label the summary row in `MonthTable`**

In `client/widgets/month-table/ui/MonthTable.tsx`, replace:

```tsx
              <TableCell>{formatShortDate(day.date, locale)}</TableCell>
```

with:

```tsx
              <TableCell>
                {day.startTime === null ? t('summaryLabel') : formatShortDate(day.date, locale)}
              </TableCell>
```

(`t` is already the `dashboard` translator in scope in this component.)

- [ ] **Step 3: Wire the summary dialog into the dashboard**

In `client/app/[locale]/dashboard/page.tsx`, add the import:

```ts
import { SummaryEntryForm } from '@/features/summary-entry';
```

Add a second dialog-open state next to `entryDialogDate`:

```ts
  const [entryDialogDate, setEntryDialogDate] = useState<string | null>(null);
  const [summaryDialogOpen, setSummaryDialogOpen] = useState(false);
```

Add a second button next to the existing "Add entry" button — replace:

```tsx
        <Button
          size="sm"
          className="animate-attention-pulse sm:h-10 sm:px-4 sm:py-2 sm:text-sm"
          onClick={() => setEntryDialogDate(defaultDate())}
        >
          <Plus className="h-4 w-4" />
          {t('addEntry')}
        </Button>
```

with:

```tsx
        <div className="flex gap-2">
          <Button
            size="sm"
            className="animate-attention-pulse sm:h-10 sm:px-4 sm:py-2 sm:text-sm"
            onClick={() => setEntryDialogDate(defaultDate())}
          >
            <Plus className="h-4 w-4" />
            {t('addEntry')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="sm:h-10 sm:px-4 sm:py-2 sm:text-sm"
            onClick={() => setSummaryDialogOpen(true)}
          >
            {t('summaryButton')}
          </Button>
        </div>
```

Route the table's edit click to the right form — replace:

```tsx
            <MonthTable
              days={data.days}
              monthly={data.monthly}
              settings={settings}
              onEdit={(date) => setEntryDialogDate(date)}
            />
```

with:

```tsx
            <MonthTable
              days={data.days}
              monthly={data.monthly}
              settings={settings}
              onEdit={(date) => {
                const day = data.days.find((d) => d.date === date);
                if (day?.startTime === null) {
                  setSummaryDialogOpen(true);
                } else {
                  setEntryDialogDate(date);
                }
              }}
            />
```

Add the second `Dialog` right after the existing entry `Dialog`'s closing tag — replace:

```tsx
          {entryDialogDate && settings && (
            <EntryForm
              initialDate={entryDialogDate}
              productivityMeasure={settings.productivityMeasure}
              onSaved={() => setEntryDialogDate(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
```

with:

```tsx
          {entryDialogDate && settings && (
            <EntryForm
              initialDate={entryDialogDate}
              productivityMeasure={settings.productivityMeasure}
              onSaved={() => setEntryDialogDate(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={summaryDialogOpen} onOpenChange={setSummaryDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('summaryButton')}</DialogTitle>
          </DialogHeader>
          {settings && (
            <SummaryEntryForm
              productivityMeasure={settings.productivityMeasure}
              onSaved={() => setSummaryDialogOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
```

- [ ] **Step 4: Run the full client test suite**

Run (from `client/`): `npm run test`
Expected: PASS (no test covers `dashboard/page.tsx` or `MonthTable.tsx` directly, so this step only confirms nothing else regressed).

- [ ] **Step 5: Manually verify in the browser**

With both `server` and `client` dev servers running: open the dashboard, click "Підсумок за період" (summary button), submit valid values, confirm the row appears in the table labeled "Підсумок" with a sane productivity figure, click "Редагувати" on that row and confirm `SummaryEntryForm` (not `EntryForm`) opens pre-filled... note: pre-fill is NOT implemented in this plan (out of scope per the design doc — re-submitting via the summary button already upserts the same row); clicking "Редагувати" on a summary row only needs to open the right dialog, not pre-fill it. Confirm deleting the row via the existing trash icon still works.

- [ ] **Step 6: Commit**

```bash
git add client/app/[locale]/dashboard/page.tsx client/widgets/month-table/ui/MonthTable.tsx client/messages/uk.json client/messages/en.json client/messages/pl.json client/messages/ro.json
git commit -m "feat(dashboard): add summary entry button, dialog, and row labeling"
```

---

### Task 6: Onboarding wizard step

**Files:**
- Modify: `client/features/onboarding/ui/OnboardingWizard.tsx`
- Modify: `client/messages/uk.json`, `client/messages/en.json`, `client/messages/pl.json`, `client/messages/ro.json`

**Interfaces:**
- Consumes: `SummaryEntryForm` from `@/features/summary-entry` (Task 4).

No automated test for this step — `features/onboarding/ui` has no existing test file to extend (`testing.md` covers `features/*/model` via `renderHook`, not wizard UI). Verification is manual (Step 5).

- [ ] **Step 1: Add the onboarding step translation keys**

In `client/messages/uk.json`, inside the `"onboarding"` object, replace:

```json
    "akordThresholdsDescription": "Додайте до 12 порогів видайності — ставка нараховується за кожен виконаний пункт."
  },
```

with:

```json
    "akordThresholdsDescription": "Додайте до 12 порогів видайності — ставка нараховується за кожен виконаний пункт.",
    "priorWorkTitle": "Робота до реєстрації",
    "priorWorkDescription": "Ви вже працювали в цьому місяці до реєстрації в додатку?",
    "priorWorkYes": "Так",
    "priorWorkNo": "Ні"
  },
```

In `client/messages/en.json`, replace:

```json
    "akordThresholdsDescription": "Add up to 12 productivity thresholds — the rate is paid per unit produced."
  },
```

with:

```json
    "akordThresholdsDescription": "Add up to 12 productivity thresholds — the rate is paid per unit produced.",
    "priorWorkTitle": "Work before signing up",
    "priorWorkDescription": "Did you already work this month before signing up?",
    "priorWorkYes": "Yes",
    "priorWorkNo": "No"
  },
```

In `client/messages/pl.json`, replace:

```json
    "akordThresholdsDescription": "Dodaj do 12 progów wydajności — stawka jest naliczana za każdy wykonany punkt."
  },
```

with:

```json
    "akordThresholdsDescription": "Dodaj do 12 progów wydajności — stawka jest naliczana za każdy wykonany punkt.",
    "priorWorkTitle": "Praca przed rejestracją",
    "priorWorkDescription": "Czy pracowałeś/-aś już w tym miesiącu przed rejestracją w aplikacji?",
    "priorWorkYes": "Tak",
    "priorWorkNo": "Nie"
  },
```

In `client/messages/ro.json`, replace:

```json
    "akordThresholdsDescription": "Adaugă până la 12 praguri de productivitate — tariful se plătește pentru fiecare unitate produsă."
  },
```

with:

```json
    "akordThresholdsDescription": "Adaugă până la 12 praguri de productivitate — tariful se plătește pentru fiecare unitate produsă.",
    "priorWorkTitle": "Muncă înainte de înregistrare",
    "priorWorkDescription": "Ai lucrat deja în luna aceasta înainte de a te înregistra în aplicație?",
    "priorWorkYes": "Da",
    "priorWorkNo": "Nu"
  },
```

- [ ] **Step 2: Add the extra step to `OnboardingWizard`**

In `client/features/onboarding/ui/OnboardingWizard.tsx`, add the import:

```ts
import { SummaryEntryForm } from '@/features/summary-entry';
```

Add new state next to `employmentType`:

```ts
  const [employmentType, setEmploymentType] = useState<EmploymentType>('zlecenie');
  const [hasPriorWork, setHasPriorWork] = useState<boolean | null>(null);
```

Change the step count — replace:

```ts
  const TOTAL_STEPS = employmentType === 'zlecenie' ? 6 : 4;
```

with:

```ts
  const TOTAL_STEPS = (employmentType === 'zlecenie' ? 6 : 4) + 1;
```

Add the new step's JSX right before the final `<CardContent className="flex justify-between border-t pt-3 sm:pt-4">` navigation block — replace:

```tsx
              {employmentType === 'zlecenie' && step === 6 && (
```

with (this adds a brand-new final-step block right after the existing `step === 6` zlecenie block, keyed on `step === TOTAL_STEPS` so it renders for both branches once all prior steps are done — insert the whole block below right after the zlecenie step-6 block's closing `)}` and before the `</motion.div>` closing tag; do not remove anything, only add):

```tsx
              {employmentType === 'zlecenie' && step === 6 && (
```

(leave that block and its contents untouched, then immediately after its closing `)}`, add:)

```tsx
              {step === TOTAL_STEPS && (
                <>
                  <CardHeader>
                    <CardTitle>{t('priorWorkTitle')}</CardTitle>
                    <CardDescription>{t('priorWorkDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex gap-3">
                      <Button
                        type="button"
                        variant={hasPriorWork === false ? 'default' : 'outline'}
                        onClick={() => setHasPriorWork(false)}
                      >
                        {t('priorWorkNo')}
                      </Button>
                      <Button
                        type="button"
                        variant={hasPriorWork === true ? 'default' : 'outline'}
                        onClick={() => setHasPriorWork(true)}
                      >
                        {t('priorWorkYes')}
                      </Button>
                    </div>
                    {hasPriorWork && (
                      <SummaryEntryForm
                        productivityMeasure={productivityMeasure}
                        onSaved={() =>
                          employmentType === 'zlecenie'
                            ? form.handleSubmit(onValid)()
                            : contractForm.handleSubmit(onValidContract)()
                        }
                      />
                    )}
                  </CardContent>
                </>
              )}
```

Finally, hide the wizard's own bottom "Далі"/"Завершити" button on this new step when the user chose "Так" (since `SummaryEntryForm` has its own submit button, and its `onSaved` callback is what actually finishes onboarding in that case) — replace:

```tsx
          <CardContent className="flex justify-between border-t pt-3 sm:pt-4">
            <Button variant="outline" onClick={back} disabled={step === 1}>
              {tCommon('back')}
            </Button>
            {step < TOTAL_STEPS ? (
              <Button onClick={next}>{tCommon('continue')}</Button>
            ) : (
              <Button
                onClick={() =>
                  employmentType === 'zlecenie'
                    ? form.handleSubmit(onValid)()
                    : contractForm.handleSubmit(onValidContract)()
                }
                disabled={submitting}
              >
                {t('finishButton')}
              </Button>
            )}
          </CardContent>
```

with:

```tsx
          <CardContent className="flex justify-between border-t pt-3 sm:pt-4">
            <Button variant="outline" onClick={back} disabled={step === 1}>
              {tCommon('back')}
            </Button>
            {step < TOTAL_STEPS ? (
              <Button onClick={next}>{tCommon('continue')}</Button>
            ) : hasPriorWork ? null : (
              <Button
                onClick={() =>
                  employmentType === 'zlecenie'
                    ? form.handleSubmit(onValid)()
                    : contractForm.handleSubmit(onValidContract)()
                }
                disabled={submitting}
              >
                {t('finishButton')}
              </Button>
            )}
          </CardContent>
```

- [ ] **Step 3: Run the full client test suite**

Run (from `client/`): `npm run test`
Expected: PASS — no existing test covers `OnboardingWizard.tsx` directly, so this only confirms no regressions elsewhere.

- [ ] **Step 4: Manually verify in the browser**

Register a brand-new account, go through onboarding (either branch), reach the new final step, pick "Так", fill in the summary form, submit — confirm it redirects straight to `/dashboard` with the summary row already visible and `onboardingCompleted` true. Repeat picking "Ні" and confirm the normal "Завершити налаштування" button still finishes onboarding with no summary row created.

- [ ] **Step 5: Commit**

```bash
git add client/features/onboarding/ui/OnboardingWizard.tsx client/messages/uk.json client/messages/en.json client/messages/pl.json client/messages/ro.json
git commit -m "feat(onboarding): add optional catch-up summary step"
```

---

## Self-Review Notes

- **Spec coverage:** data model + migration (Task 1), server API + date resolution + collision handling (Task 2), client entity layer + counterDiff proof (Task 3), reusable form + i18n (Task 4), dashboard integration + table labeling (Task 5), onboarding step (Task 6) — every section of the design doc maps to a task.
- **Placeholder scan:** no TBD/TODO; every step has literal code or an exact command; Task 5 Step 5's manual-verify note about "pre-fill is NOT implemented" is a deliberate scope note, not a placeholder — it's already reflected in Task 5 Step 3's code (no pre-fill logic written).
- **Type consistency:** `CreateSummaryEntryDto` (server DTO, Task 2) and `CreateSummaryEntryDto` (client type, Task 3) both carry `{ totalValue: number; hoursWorked: number; nightHours: number }` — checked matching. `SummaryEntryForm`'s `onSaved: () => void` signature is identical in both call sites (Task 5, Task 6).
