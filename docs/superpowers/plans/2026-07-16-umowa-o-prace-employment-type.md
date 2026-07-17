# Umowa o pracę Employment Type Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a second pay model ("umowa o pracę" / etatowi) alongside the existing "zlecenie" model: gross hourly rate, night/overtime surcharges, an akord productivity bonus reusing the existing threshold mechanism, and removable custom monthly bonuses — selectable at onboarding and switchable later in the profile.

**Architecture:** `UserSettings` gains one switch field (`employmentType`). A new sibling module `contract-settings` (server) / entity slice (client) holds everything specific to umowa o pracę: `ContractSettings` (1:1 User), `AkordThreshold[]` (same shape as the existing `Threshold`), `CustomBonus[]`. `DailyEntry` gains two computed overtime columns. `CalculationService` gets a second, parallel pair of methods (`calculateDailyContract`/`calculateMonthlyContract`) that reuse the existing `findThreshold` helper and write into the **same** `DailyResult`/`MonthlySummary` shape (extended with a few new optional-but-always-present fields), so every dashboard widget keeps working for both employment types with only small, additive changes — no parallel type universe on the client.

**Tech Stack:** NestJS + TypeORM + Postgres (server), Next.js App Router + FSD + Zustand + TanStack Query + react-hook-form + zod (client), Jest (server tests), Vitest + Testing Library (client tests).

## Global Constraints

- Overtime = `hoursWorked > 8` (anything beyond 8h/shift), per user confirmation. No weekly/monthly norm.
- Employment type is a **mutable** settings field (`UserSettings.employmentType`), not a one-time registration choice — user confirmed it can be changed later.
- Akord bonus uses the exact same threshold-lookup mechanism as today's `findThreshold`, but always pays `rate * totalValue` (never `rate * hoursWorked`) — this is structurally identical to the existing `paymentType: 'per_package'` formula.
- Custom bonuses are named, user-added/removable, and recur **every month** until removed (not one-off, not tied to a single day) — apply once per month, never multiplied by day count.
- NEVER `any`/`as any`. Props/DTOs use `interface`. Regular `function` declarations only for components/hooks (no arrow components). Routes referenced via each module's `constants/*.routes.ts`, never literal strings in `@Controller()`/`@Get()`/etc.
- All new UI copy must be added to **all four** locale files (`uk`, `en`, `pl`, `ro`) — never leave a locale with a missing key.
- Entity/schema changes require a generated TypeORM migration (`npm run migration:generate`), even though local dev auto-syncs.
- Commit after every task, Conventional Commits style (`feat(scope): ...`), per `.claude/rules/git.md`.
- Server tests co-located `*.spec.ts` (Jest); client tests co-located `*.test.ts(x)` (Vitest). One `describe` per file, one `it` per behavior.

---

## File Map

**Server — new:**
- `server/src/contract-settings/entities/contract-settings.entity.ts`
- `server/src/contract-settings/entities/akord-threshold.entity.ts`
- `server/src/contract-settings/entities/custom-bonus.entity.ts`
- `server/src/contract-settings/default-contract-settings.ts`
- `server/src/contract-settings/dto/update-contract-settings.dto.ts`
- `server/src/contract-settings/dto/create-custom-bonus.dto.ts`
- `server/src/contract-settings/constants/contract-settings.routes.ts`
- `server/src/contract-settings/contract-settings.service.ts`
- `server/src/contract-settings/contract-settings.service.spec.ts`
- `server/src/contract-settings/contract-settings.controller.ts`
- `server/src/contract-settings/contract-settings.module.ts`
- `server/src/db/migrations/<timestamp>-AddContractSettings.ts` (generated)

**Server — modified:**
- `server/src/settings/entities/user-settings.entity.ts` (add `employmentType`)
- `server/src/settings/dto/update-settings.dto.ts` (add `employmentType`)
- `server/src/users/entities/user.entity.ts` (add `contractSettings` relation)
- `server/src/users/users.service.ts` (create `ContractSettings` on register)
- `server/src/users/users.module.ts` (register new entities for cascade save — see Task 3)
- `server/src/config/data-source.options.ts` (register new entities)
- `server/src/entries/shift-time.util.ts` (overtime day/night split)
- `server/src/entries/entities/daily-entry.entity.ts` (add `overtimeDayHours`/`overtimeNightHours`)
- `server/src/entries/entries.service.ts` (dispatch by `employmentType`)
- `server/src/calculation/calculation.types.ts` (extend result types + contract types)
- `server/src/calculation/calculation.service.ts` (`calculateDailyContract`/`calculateMonthlyContract`)
- `server/src/app.module.ts` (register `ContractSettingsModule`)

**Client — new:**
- `client/entities/contract-settings/model/types.ts`
- `client/entities/contract-settings/api/contract-settings.ts`
- `client/entities/contract-settings/api/useContractSettingsQuery.ts`
- `client/entities/contract-settings/api/useUpdateContractSettingsMutation.ts`
- `client/entities/contract-settings/api/useCreateCustomBonusMutation.ts`
- `client/entities/contract-settings/api/useDeleteCustomBonusMutation.ts`
- `client/entities/contract-settings/index.ts`
- `client/features/onboarding/ui/ThresholdsFieldArray.tsx`
- `client/features/onboarding/ui/ThresholdsFieldArray.test.tsx`
- `client/features/profile-form/ui/CustomBonusesSection.tsx`
- `client/features/profile-form/model/useCustomBonuses.ts`
- `client/features/profile-form/model/useCustomBonuses.test.ts`

**Client — modified:**
- `client/entities/settings/model/types.ts` (add `EmploymentType`, field)
- `client/entities/settings/index.ts` (export `EmploymentType`)
- `client/entities/entry/model/types.ts` (extend `DailyResult`/`MonthlySummary`/`DailyEntryRow`)
- `client/features/onboarding/ui/OnboardingWizard.tsx` (step 0 + branch + shared table)
- `client/features/onboarding/index.ts` (export `ThresholdsFieldArray`)
- `client/features/profile-form/ui/ProfileForm.tsx` (branch + bonuses section)
- `client/widgets/month-table/ui/MonthTable.tsx` (overtime columns)
- `client/widgets/month-table/ui/totals-row.tsx` (overtime columns)
- `client/messages/{uk,en,pl,ro}.json` (new keys)

---

### Task 1: `UserSettings.employmentType` field

**Files:**
- Modify: `server/src/settings/entities/user-settings.entity.ts`
- Modify: `server/src/settings/dto/update-settings.dto.ts`
- Modify: `client/entities/settings/model/types.ts`
- Modify: `client/entities/settings/index.ts`

**Interfaces:**
- Produces: `EmploymentType = 'zlecenie' | 'umowa_o_prace'` (both server and client), `UserSettings.employmentType: EmploymentType`, `UpdateSettingsDto.employmentType?: EmploymentType`.

- [ ] **Step 1: Add the type and column on the server entity**

In `server/src/settings/entities/user-settings.entity.ts`, add after the existing `PaymentType` export:

```ts
export type EmploymentType = 'zlecenie' | 'umowa_o_prace';
```

And add this column inside the `UserSettings` class, right after `currency`:

```ts
  @Column({ type: 'varchar', default: 'zlecenie' })
  employmentType: EmploymentType;
```

- [ ] **Step 2: Add the DTO field**

In `server/src/settings/dto/update-settings.dto.ts`, add to `UpdateSettingsDto`:

```ts
  @IsOptional()
  @IsIn(['zlecenie', 'umowa_o_prace'])
  employmentType?: 'zlecenie' | 'umowa_o_prace';
```

- [ ] **Step 3: Mirror on the client**

In `client/entities/settings/model/types.ts`, add:

```ts
export type EmploymentType = 'zlecenie' | 'umowa_o_prace';
```

And add `employmentType: EmploymentType;` as a field on the `UserSettings` interface (after `currency`).

- [ ] **Step 4: Export the new type from the entity's public API**

In `client/entities/settings/index.ts`, add `EmploymentType` to the `export type { ... }` block (alongside `ProductivityMeasure`, `PaymentType`).

- [ ] **Step 5: Verify server typecheck**

Run: `cd server && npx tsc --noEmit`
Expected: no new errors (existing `settings.service.ts` doesn't touch `employmentType` yet, which is fine — `dto.employmentType !== undefined` guard will be added implicitly by the generic pass-through in Task 7's controller wiring; for now the field is simply unused, which is not a TS error).

Note: `SettingsService.update` does not yet copy `dto.employmentType` onto the entity — add that now to keep the field functional immediately:

In `server/src/settings/settings.service.ts`, add after the `currency` assignment:

```ts
    if (dto.employmentType !== undefined)
      settings.employmentType = dto.employmentType;
```

- [ ] **Step 6: Commit**

```bash
git add server/src/settings/entities/user-settings.entity.ts server/src/settings/dto/update-settings.dto.ts server/src/settings/settings.service.ts client/entities/settings/model/types.ts client/entities/settings/index.ts
git commit -m "feat(settings): add employmentType switch field"
```

---

### Task 2: `ContractSettings` / `AkordThreshold` / `CustomBonus` entities

**Files:**
- Create: `server/src/contract-settings/entities/contract-settings.entity.ts`
- Create: `server/src/contract-settings/entities/akord-threshold.entity.ts`
- Create: `server/src/contract-settings/entities/custom-bonus.entity.ts`
- Modify: `server/src/users/entities/user.entity.ts`
- Modify: `server/src/config/data-source.options.ts`

**Interfaces:**
- Produces: `ContractSettings { id, user, grossRate, nightBonusRate, overtimeDayRate, overtimeNightRate, akordThresholds: AkordThreshold[], customBonuses: CustomBonus[] }`, `AkordThreshold { id, contractSettings, level, minValue, maxValue, rate }`, `CustomBonus { id, contractSettings, name, amount, createdAt }`.

- [ ] **Step 1: Create the `AkordThreshold` entity**

`server/src/contract-settings/entities/akord-threshold.entity.ts`:

```ts
import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ContractSettings } from './contract-settings.entity';
import { NumericTransformer } from '../../common/types/numeric.transformer';

@Entity('akord_thresholds')
export class AkordThreshold {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ContractSettings, (s) => s.akordThresholds, {
    onDelete: 'CASCADE',
  })
  contractSettings: ContractSettings;

  @Column({ type: 'int' })
  level: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  minValue: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  maxValue: number;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  rate: number;
}
```

- [ ] **Step 2: Create the `CustomBonus` entity**

`server/src/contract-settings/entities/custom-bonus.entity.ts`:

```ts
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ContractSettings } from './contract-settings.entity';
import { NumericTransformer } from '../../common/types/numeric.transformer';

@Entity('custom_bonuses')
export class CustomBonus {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ContractSettings, (s) => s.customBonuses, {
    onDelete: 'CASCADE',
  })
  contractSettings: ContractSettings;

  @Column()
  name: string;

  @Column({ type: 'numeric', transformer: NumericTransformer })
  amount: number;

  @CreateDateColumn()
  createdAt: Date;
}
```

- [ ] **Step 3: Create the `ContractSettings` entity**

`server/src/contract-settings/entities/contract-settings.entity.ts`:

```ts
import {
  Column,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { AkordThreshold } from './akord-threshold.entity';
import { CustomBonus } from './custom-bonus.entity';
import { NumericTransformer } from '../../common/types/numeric.transformer';

@Entity('contract_settings')
export class ContractSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User, (u) => u.contractSettings, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: User;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  grossRate: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  nightBonusRate: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  overtimeDayRate: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  overtimeNightRate: number;

  @OneToMany(() => AkordThreshold, (t) => t.contractSettings, {
    cascade: true,
    eager: true,
  })
  akordThresholds: AkordThreshold[];

  @OneToMany(() => CustomBonus, (b) => b.contractSettings, {
    cascade: true,
    eager: true,
  })
  customBonuses: CustomBonus[];
}
```

- [ ] **Step 4: Add the inverse relation on `User`**

In `server/src/users/entities/user.entity.ts`, add the import:

```ts
import { ContractSettings } from '../../contract-settings/entities/contract-settings.entity';
```

And add this field to the `User` class, right after the existing `settings` relation:

```ts
  @OneToOne(() => ContractSettings, (c) => c.user, { cascade: true })
  contractSettings: ContractSettings;
```

- [ ] **Step 5: Register the new entities with TypeORM**

In `server/src/config/data-source.options.ts`, add imports:

```ts
import { ContractSettings } from '../contract-settings/entities/contract-settings.entity';
import { AkordThreshold } from '../contract-settings/entities/akord-threshold.entity';
import { CustomBonus } from '../contract-settings/entities/custom-bonus.entity';
```

And extend the `entities` array:

```ts
    entities: [
      User,
      UserSettings,
      Threshold,
      DailyEntry,
      ContractSettings,
      AkordThreshold,
      CustomBonus,
    ],
```

- [ ] **Step 6: Verify server typecheck**

Run: `cd server && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Commit**

```bash
git add server/src/contract-settings/entities server/src/users/entities/user.entity.ts server/src/config/data-source.options.ts
git commit -m "feat(contract-settings): add ContractSettings/AkordThreshold/CustomBonus entities"
```

---

### Task 3: Default contract settings + create on registration

**Files:**
- Create: `server/src/contract-settings/default-contract-settings.ts`
- Modify: `server/src/users/users.service.ts`
- Modify: `server/src/users/users.module.ts`

**Interfaces:**
- Consumes: `ContractSettings`, `AkordThreshold` (Task 2).
- Produces: `buildDefaultContractSettings(): ContractSettings`.

- [ ] **Step 1: Write the default builder**

`server/src/contract-settings/default-contract-settings.ts`:

```ts
import { ContractSettings } from './entities/contract-settings.entity';
import { AkordThreshold } from './entities/akord-threshold.entity';

export function buildDefaultContractSettings(): ContractSettings {
  const settings = new ContractSettings();
  settings.grossRate = 0;
  settings.nightBonusRate = 0;
  settings.overtimeDayRate = 0;
  settings.overtimeNightRate = 0;
  settings.akordThresholds = [
    { level: 1, minValue: 0, maxValue: 99.99, rate: 0 },
    { level: 2, minValue: 100, maxValue: 109.99, rate: 0.03 },
    { level: 3, minValue: 110, maxValue: 119.99, rate: 0.04 },
    { level: 4, minValue: 120, maxValue: 129.99, rate: 0.046 },
    { level: 5, minValue: 130, maxValue: 139.99, rate: 0.054 },
    { level: 6, minValue: 140, maxValue: 149.99, rate: 0.059 },
    { level: 7, minValue: 150, maxValue: 164.99, rate: 0.0595 },
    { level: 8, minValue: 165, maxValue: 179.99, rate: 0.0607 },
    { level: 9, minValue: 180, maxValue: 999999, rate: 0.0616 },
  ].map((t) => Object.assign(new AkordThreshold(), t));
  settings.customBonuses = [];
  return settings;
}
```

- [ ] **Step 2: Wire it into `createWithDefaults`**

In `server/src/users/users.service.ts`, add the import:

```ts
import { buildDefaultContractSettings } from '../contract-settings/default-contract-settings';
```

And add `contractSettings: buildDefaultContractSettings(),` to the `this.users.create({...})` call, alongside the existing `settings: buildDefaultSettings(),` line.

- [ ] **Step 3: Register the new entities for cascade save in `UsersModule`**

In `server/src/users/users.module.ts`, add imports:

```ts
import { ContractSettings } from '../contract-settings/entities/contract-settings.entity';
import { AkordThreshold } from '../contract-settings/entities/akord-threshold.entity';
import { CustomBonus } from '../contract-settings/entities/custom-bonus.entity';
```

And extend `TypeOrmModule.forFeature([...])`:

```ts
    TypeOrmModule.forFeature([User, ContractSettings, AkordThreshold, CustomBonus]),
```

(This mirrors how `User` alone was registered before — `UsersService` doesn't inject repositories for the new entities directly, but registering them here keeps the module's `forFeature` list honest about what it persists via cascade, and avoids relying on another module having registered them first.)

- [ ] **Step 4: Verify server typecheck**

Run: `cd server && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 5: Commit**

```bash
git add server/src/contract-settings/default-contract-settings.ts server/src/users/users.service.ts server/src/users/users.module.ts
git commit -m "feat(contract-settings): seed default ContractSettings on registration"
```

---

### Task 4: Overtime day/night split in `shift-time.util.ts` (TDD)

**Files:**
- Modify: `server/src/entries/shift-time.util.ts`
- Modify: `server/src/entries/shift-time.util.spec.ts`

**Interfaces:**
- Produces: `ShiftResult { hoursWorked, nightHours, overtimeDayHours, overtimeNightHours }`, same `computeShift(startTime, endTime)` signature.

- [ ] **Step 1: Write the failing tests**

Add to `server/src/entries/shift-time.util.spec.ts` (new `it` blocks inside the existing `describe('computeShift', ...)`):

```ts
  it('reports zero overtime for an exactly-8-hour day shift', () => {
    const r = computeShift('08:00', '16:00');
    expect(r.overtimeDayHours).toBe(0);
    expect(r.overtimeNightHours).toBe(0);
  });

  it('splits a 10-hour day shift into 8 normal + 2 day overtime hours', () => {
    const r = computeShift('08:00', '18:00');
    expect(r.overtimeDayHours).toBe(2);
    expect(r.overtimeNightHours).toBe(0);
  });

  it('counts overtime hours that fall in the night window as night overtime', () => {
    // 14:00 -> 00:00 = 10h. First 8h (14:00-22:00) are normal, last 2h
    // (22:00-00:00) are overtime and entirely inside the night window.
    const r = computeShift('14:00', '00:00');
    expect(r.hoursWorked).toBe(10);
    expect(r.overtimeDayHours).toBe(0);
    expect(r.overtimeNightHours).toBe(2);
  });

  it('splits overtime across the day/night boundary', () => {
    // 13:00 -> 00:00 = 11h. First 8h (13:00-21:00) normal. Remaining 3h
    // overtime (21:00-00:00): 21:00-22:00 is day overtime (1h),
    // 22:00-00:00 is night overtime (2h).
    const r = computeShift('13:00', '00:00');
    expect(r.hoursWorked).toBe(11);
    expect(r.overtimeDayHours).toBe(1);
    expect(r.overtimeNightHours).toBe(2);
  });
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd server && npx jest shift-time.util.spec.ts`
Expected: FAIL — `overtimeDayHours`/`overtimeNightHours` are `undefined` on the result.

- [ ] **Step 3: Implement the split**

Replace the full contents of `server/src/entries/shift-time.util.ts` with:

```ts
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
```

(This renames the former `nightOverlapMinutes` to the generic `overlapMinutes`, parameterized by window, and reuses it for both the night-window check and the overtime-tail/night-window intersection.)

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd server && npx jest shift-time.util.spec.ts`
Expected: PASS — all 11 tests (7 existing + 4 new) green.

- [ ] **Step 5: Commit**

```bash
git add server/src/entries/shift-time.util.ts server/src/entries/shift-time.util.spec.ts
git commit -m "feat(entries): split overtime hours into day/night in computeShift"
```

---

### Task 5: `DailyEntry` overtime columns + wire into `upsert`

**Files:**
- Modify: `server/src/entries/entities/daily-entry.entity.ts`
- Modify: `server/src/entries/entries.service.ts`

**Interfaces:**
- Consumes: `computeShift` returning `{ hoursWorked, nightHours, overtimeDayHours, overtimeNightHours }` (Task 4).
- Produces: `DailyEntry.overtimeDayHours: number`, `DailyEntry.overtimeNightHours: number`.

- [ ] **Step 1: Add the columns**

In `server/src/entries/entities/daily-entry.entity.ts`, add after `nightHours`:

```ts
  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  overtimeDayHours: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  overtimeNightHours: number;
```

- [ ] **Step 2: Wire into `EntriesService.upsert`**

In `server/src/entries/entries.service.ts`, update the destructuring and the entity assignment inside `upsert`:

```ts
  async upsert(userId: string, dto: UpsertEntryDto) {
    const { hoursWorked, nightHours, overtimeDayHours, overtimeNightHours } =
      computeShift(dto.startTime, dto.endTime);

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
    entity.overtimeDayHours = overtimeDayHours;
    entity.overtimeNightHours = overtimeNightHours;
    return this.entries.save(entity);
  }
```

- [ ] **Step 3: Verify server typecheck**

Run: `cd server && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 4: Commit**

```bash
git add server/src/entries/entities/daily-entry.entity.ts server/src/entries/entries.service.ts
git commit -m "feat(entries): persist overtime day/night hours on DailyEntry"
```

---

### Task 6: Generate and commit the migration

**Files:**
- Create: `server/src/db/migrations/<timestamp>-AddContractSettings.ts` (generated, not hand-written)

- [ ] **Step 1: Ensure the dev Postgres is reachable**

Run: `cd server && npm run migration:show`
Expected: prints applied migrations without a connection error. If it fails to connect, start the project's dev database first (check `docker-compose.yml` at the repo root, or the `DB_HOST`/`DB_PORT` in `server/.env`) before continuing.

- [ ] **Step 2: Generate the migration**

Run: `cd server && npm run migration:generate -- src/db/migrations/AddContractSettings`
Expected: a new file `server/src/db/migrations/<timestamp>-AddContractSettings.ts` is created, containing `CREATE TABLE "contract_settings"`, `"akord_thresholds"`, `"custom_bonuses"`, `ALTER TABLE "user_settings" ADD "employmentType"`, `ALTER TABLE "daily_entries" ADD "overtimeDayHours"`/`"overtimeNightHours"`, plus matching FKs.

- [ ] **Step 3: Read the generated file and confirm it only contains the expected changes**

Read the generated migration. It must not contain unrelated `DROP`/`ALTER` statements from schema drift unrelated to this feature — if it does, stop and investigate before committing (do not hand-edit an already-correct auto-generated migration; if it's wrong, regenerate after fixing the entity that caused the drift).

- [ ] **Step 4: Run the migration locally to confirm it applies cleanly**

Run: `cd server && npm run migration:run`
Expected: exits 0, prints the migration name as applied.

- [ ] **Step 5: Commit**

```bash
git add server/src/db/migrations/
git commit -m "chore(db): migration for contract settings, akord thresholds, custom bonuses, overtime hours"
```

---

### Task 7: `contract-settings` module — DTOs, service, controller

**Files:**
- Create: `server/src/contract-settings/dto/update-contract-settings.dto.ts`
- Create: `server/src/contract-settings/dto/create-custom-bonus.dto.ts`
- Create: `server/src/contract-settings/constants/contract-settings.routes.ts`
- Create: `server/src/contract-settings/contract-settings.service.ts`
- Create: `server/src/contract-settings/contract-settings.service.spec.ts`
- Create: `server/src/contract-settings/contract-settings.controller.ts`
- Create: `server/src/contract-settings/contract-settings.module.ts`
- Modify: `server/src/app.module.ts`

**Interfaces:**
- Consumes: `ContractSettings`, `AkordThreshold`, `CustomBonus` (Task 2).
- Produces: `GET/PUT /contract-settings`, `POST/DELETE /contract-settings/bonuses(/:id)`; `ContractSettingsService.getForUser(userId)`, `.update(userId, dto)`, `.addBonus(userId, dto)`, `.removeBonus(userId, bonusId)`.

- [ ] **Step 1: DTOs**

`server/src/contract-settings/dto/update-contract-settings.dto.ts`:

```ts
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNumber,
  IsOptional,
  ValidateNested,
} from 'class-validator';

export class AkordThresholdDto {
  @IsNumber()
  level: number;

  @IsNumber()
  minValue: number;

  @IsNumber()
  maxValue: number;

  @IsNumber()
  rate: number;
}

export class UpdateContractSettingsDto {
  @IsOptional()
  @IsNumber()
  grossRate?: number;

  @IsOptional()
  @IsNumber()
  nightBonusRate?: number;

  @IsOptional()
  @IsNumber()
  overtimeDayRate?: number;

  @IsOptional()
  @IsNumber()
  overtimeNightRate?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => AkordThresholdDto)
  akordThresholds?: AkordThresholdDto[];
}
```

`server/src/contract-settings/dto/create-custom-bonus.dto.ts`:

```ts
import { IsNumber, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateCustomBonusDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;

  @IsNumber()
  amount: number;
}
```

- [ ] **Step 2: Routes constant**

`server/src/contract-settings/constants/contract-settings.routes.ts`:

```ts
export const CONTRACT_SETTINGS_ROUTES = {
  ROOT: 'contract-settings',
  BONUSES: 'bonuses',
  BONUS_BY_ID: 'bonuses/:id',
};
```

- [ ] **Step 3: Service**

`server/src/contract-settings/contract-settings.service.ts`:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContractSettings } from './entities/contract-settings.entity';
import { AkordThreshold } from './entities/akord-threshold.entity';
import { CustomBonus } from './entities/custom-bonus.entity';
import { UpdateContractSettingsDto } from './dto/update-contract-settings.dto';
import { CreateCustomBonusDto } from './dto/create-custom-bonus.dto';

@Injectable()
export class ContractSettingsService {
  constructor(
    @InjectRepository(ContractSettings)
    private readonly settings: Repository<ContractSettings>,
    @InjectRepository(CustomBonus)
    private readonly bonuses: Repository<CustomBonus>,
  ) {}

  async getForUser(userId: string): Promise<ContractSettings> {
    const found = await this.settings.findOne({
      where: { user: { id: userId } },
      relations: ['akordThresholds', 'customBonuses'],
    });
    if (!found) throw new NotFoundException('Contract settings not found');
    return found;
  }

  async update(
    userId: string,
    dto: UpdateContractSettingsDto,
  ): Promise<ContractSettings> {
    const settings = await this.getForUser(userId);

    if (dto.grossRate !== undefined) settings.grossRate = dto.grossRate;
    if (dto.nightBonusRate !== undefined)
      settings.nightBonusRate = dto.nightBonusRate;
    if (dto.overtimeDayRate !== undefined)
      settings.overtimeDayRate = dto.overtimeDayRate;
    if (dto.overtimeNightRate !== undefined)
      settings.overtimeNightRate = dto.overtimeNightRate;

    if (dto.akordThresholds !== undefined) {
      settings.akordThresholds = dto.akordThresholds.map((t) =>
        Object.assign(new AkordThreshold(), t),
      );
    }

    return this.settings.save(settings);
  }

  async addBonus(
    userId: string,
    dto: CreateCustomBonusDto,
  ): Promise<CustomBonus> {
    const settings = await this.getForUser(userId);
    const bonus = this.bonuses.create({
      contractSettings: { id: settings.id } as ContractSettings,
      name: dto.name,
      amount: dto.amount,
    });
    return this.bonuses.save(bonus);
  }

  async removeBonus(userId: string, bonusId: string): Promise<void> {
    const settings = await this.getForUser(userId);
    const bonus = await this.bonuses.findOne({
      where: { id: bonusId, contractSettings: { id: settings.id } },
    });
    if (!bonus) throw new NotFoundException('Bonus not found');
    await this.bonuses.remove(bonus);
  }
}
```

- [ ] **Step 4: Service tests**

`server/src/contract-settings/contract-settings.service.spec.ts`:

```ts
import { NotFoundException } from '@nestjs/common';
import { ContractSettingsService } from './contract-settings.service';

describe('ContractSettingsService', () => {
  function buildService(overrides: {
    findOne?: jest.Mock;
    save?: jest.Mock;
    bonusFindOne?: jest.Mock;
    bonusRemove?: jest.Mock;
    bonusCreate?: jest.Mock;
    bonusSave?: jest.Mock;
  }) {
    const settingsRepo = {
      findOne: overrides.findOne ?? jest.fn(),
      save: overrides.save ?? jest.fn(),
    };
    const bonusRepo = {
      findOne: overrides.bonusFindOne ?? jest.fn(),
      remove: overrides.bonusRemove ?? jest.fn(),
      create: overrides.bonusCreate ?? jest.fn((v) => v),
      save: overrides.bonusSave ?? jest.fn(),
    };
    const service = new ContractSettingsService(
      settingsRepo as any,
      bonusRepo as any,
    );
    return { service, settingsRepo, bonusRepo };
  }

  it('throws NotFoundException when contract settings are missing', async () => {
    const { service } = buildService({ findOne: jest.fn().mockResolvedValue(null) });
    await expect(service.getForUser('u1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('only updates fields present in the DTO', async () => {
    const existing = { id: 's1', grossRate: 10, nightBonusRate: 2 };
    const save = jest.fn().mockImplementation((s) => s);
    const { service } = buildService({
      findOne: jest.fn().mockResolvedValue(existing),
      save,
    });

    await service.update('u1', { grossRate: 25 });

    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ grossRate: 25, nightBonusRate: 2 }),
    );
  });

  it('adds a bonus scoped to the user contract settings', async () => {
    const existing = { id: 's1' };
    const bonusSave = jest.fn().mockResolvedValue({ id: 'b1', name: 'X', amount: 100 });
    const { service } = buildService({
      findOne: jest.fn().mockResolvedValue(existing),
      bonusSave,
    });

    await service.addBonus('u1', { name: 'X', amount: 100 });

    expect(bonusSave).toHaveBeenCalled();
  });

  it('throws NotFoundException when removing a bonus that does not belong to the user', async () => {
    const existing = { id: 's1' };
    const { service } = buildService({
      findOne: jest.fn().mockResolvedValue(existing),
      bonusFindOne: jest.fn().mockResolvedValue(null),
    });

    await expect(service.removeBonus('u1', 'nonexistent')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
```

- [ ] **Step 5: Run the new tests**

Run: `cd server && npx jest contract-settings.service.spec.ts`
Expected: PASS — 4 tests green.

- [ ] **Step 6: Controller**

`server/src/contract-settings/contract-settings.controller.ts`:

```ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { ContractSettingsService } from './contract-settings.service';
import { UpdateContractSettingsDto } from './dto/update-contract-settings.dto';
import { CreateCustomBonusDto } from './dto/create-custom-bonus.dto';
import { CONTRACT_SETTINGS_ROUTES } from './constants/contract-settings.routes';

// Protected by the global JwtAuthGuard (see app.module.ts) — no @UseGuards needed here.
@Controller(CONTRACT_SETTINGS_ROUTES.ROOT)
export class ContractSettingsController {
  constructor(private readonly settings: ContractSettingsService) {}

  @Get()
  get(@CurrentUser() user: JwtUser) {
    return this.settings.getForUser(user.userId);
  }

  @Put()
  update(@CurrentUser() user: JwtUser, @Body() dto: UpdateContractSettingsDto) {
    return this.settings.update(user.userId, dto);
  }

  @Post(CONTRACT_SETTINGS_ROUTES.BONUSES)
  addBonus(@CurrentUser() user: JwtUser, @Body() dto: CreateCustomBonusDto) {
    return this.settings.addBonus(user.userId, dto);
  }

  @Delete(CONTRACT_SETTINGS_ROUTES.BONUS_BY_ID)
  @HttpCode(204)
  removeBonus(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.settings.removeBonus(user.userId, id);
  }
}
```

- [ ] **Step 7: Module**

`server/src/contract-settings/contract-settings.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ContractSettings } from './entities/contract-settings.entity';
import { AkordThreshold } from './entities/akord-threshold.entity';
import { CustomBonus } from './entities/custom-bonus.entity';
import { ContractSettingsService } from './contract-settings.service';
import { ContractSettingsController } from './contract-settings.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([ContractSettings, AkordThreshold, CustomBonus]),
  ],
  providers: [ContractSettingsService],
  controllers: [ContractSettingsController],
  exports: [ContractSettingsService],
})
export class ContractSettingsModule {}
```

- [ ] **Step 8: Register in `AppModule`**

In `server/src/app.module.ts`, add the import:

```ts
import { ContractSettingsModule } from './contract-settings/contract-settings.module';
```

And add `ContractSettingsModule,` to the `imports` array, next to `SettingsModule`.

- [ ] **Step 9: Verify build**

Run: `cd server && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 10: Commit**

```bash
git add server/src/contract-settings server/src/app.module.ts
git commit -m "feat(contract-settings): add CRUD module for rates, akord thresholds, and bonuses"
```

---

### Task 8: Extend calculation types + `calculateDailyContract`/`calculateMonthlyContract` (TDD)

**Files:**
- Modify: `server/src/calculation/calculation.types.ts`
- Modify: `server/src/calculation/calculation.service.ts`
- Create: `server/src/calculation/calculation.service.spec.ts`

**Interfaces:**
- Consumes: `ThresholdDef`, `findThreshold` (existing).
- Produces: `ContractCalcSettings`, `ContractDailyInput`; `DailyResult`/`MonthlySummary` extended with `overtimeBonus: number`, `akordBonus: number` (both always present, `0` for the zlecenie path); `MonthlySummary` also gets `totalOvertimeDayHours`, `totalOvertimeNightHours`, `customBonusesTotal`; `CalculationService.calculateDailyContract(input, settings): DailyResult`, `.calculateMonthlyContract(entries, settings, customBonusesTotal): MonthlySummary`.

- [ ] **Step 1: Extend `calculation.types.ts`**

Add `overtimeBonus: number;` and `akordBonus: number;` to both `DailyResult` and `MonthlySummary` (after `housingBonus`, before `total`). Add `totalOvertimeDayHours: number;`, `totalOvertimeNightHours: number;`, and `customBonusesTotal: number;` to `MonthlySummary` (after `totalNightHours`, before `productivity`). Then append the new contract-specific types at the end of the file:

```ts
export interface ContractCalcSettings {
  grossRate: number;
  nightBonusRate: number;
  overtimeDayRate: number;
  overtimeNightRate: number;
  akordThresholds: ThresholdDef[];
}

export interface ContractDailyInput {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
}
```

The full file after this step:

```ts
export type ProductivityMeasure = 'points' | 'packages';
export type PaymentType = 'per_hour' | 'per_package';

export interface ThresholdDef {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

export interface CalcSettings {
  paymentType: PaymentType;
  nightBonusEnabled: boolean;
  nightBonusRate: number;
  housingBonusEnabled: boolean;
  housingBonusAmount: number;
  thresholds: ThresholdDef[];
}

export interface DailyInput {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
}

export interface DailyResult {
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  total: number;
}

export interface MonthlySummary {
  totalValue: number;
  totalHours: number;
  totalNightHours: number;
  totalOvertimeDayHours: number;
  totalOvertimeNightHours: number;
  customBonusesTotal: number;
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  total: number;
}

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

export interface ContractCalcSettings {
  grossRate: number;
  nightBonusRate: number;
  overtimeDayRate: number;
  overtimeNightRate: number;
  akordThresholds: ThresholdDef[];
}

export interface ContractDailyInput {
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  overtimeDayHours: number;
  overtimeNightHours: number;
}
```

- [ ] **Step 2: Fix the now-incomplete existing zlecenie return objects**

`calculateDaily` and `calculateMonthly` in `calculation.service.ts` construct `DailyResult`/`MonthlySummary` object literals that are now missing the two new required fields. Add `overtimeBonus: 0` and `akordBonus: 0` (both always zero on the zlecenie path) to every object literal that currently returns a `DailyResult` or `MonthlySummary` (the early-return branches and the final `return` in each method) — four places total, two per method. Also add `totalOvertimeDayHours: 0, totalOvertimeNightHours: 0, customBonusesTotal: 0,` to both `MonthlySummary` object literals (early return and final return) since a zlecenie month never has contract overtime/bonuses.

- [ ] **Step 3: Verify existing tests still pass after Step 2's structural fix**

Run: `cd server && npx tsc --noEmit`
Expected: no errors (this confirms every `DailyResult`/`MonthlySummary` literal now satisfies the extended interface — TypeScript will flag any literal you missed).

- [ ] **Step 4: Write the failing tests for the contract calculation methods**

`server/src/calculation/calculation.service.spec.ts`:

```ts
import { CalculationService } from './calculation.service';
import { ContractCalcSettings, ContractDailyInput } from './calculation.types';

describe('CalculationService — contract (umowa o pracę)', () => {
  const service = new CalculationService();

  const baseSettings: ContractCalcSettings = {
    grossRate: 20,
    nightBonusRate: 5,
    overtimeDayRate: 10,
    overtimeNightRate: 15,
    akordThresholds: [
      { level: 1, minValue: 0, maxValue: 99.99, rate: 0 },
      { level: 2, minValue: 100, maxValue: 149.99, rate: 0.05 },
      { level: 3, minValue: 150, maxValue: 999999, rate: 0.06 },
    ],
  };

  describe('calculateDailyContract', () => {
    it('pays gross rate for all hours plus night and overtime surcharges', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 10,
        nightHours: 2,
        overtimeDayHours: 1,
        overtimeNightHours: 1,
      };
      const result = service.calculateDailyContract(input, baseSettings);

      expect(result.basePay).toBe(200); // 20 * 10
      expect(result.nightBonus).toBe(10); // 5 * 2
      expect(result.overtimeBonus).toBe(25); // 10*1 + 15*1
      expect(result.total).toBe(235);
    });

    it('adds an akord bonus based on the threshold for totalValue/hoursWorked', () => {
      const input: ContractDailyInput = {
        totalValue: 160,
        hoursWorked: 8,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
      };
      // productivity = 20 -> below lowest threshold (100) -> null threshold, rate 0
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.threshold).toBeNull();
      expect(result.akordBonus).toBe(0);
    });

    it('pays akord bonus as rate * totalValue when productivity crosses a threshold', () => {
      const input: ContractDailyInput = {
        totalValue: 1300,
        hoursWorked: 8,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
      };
      // productivity = 162.5 -> level 3 threshold, rate 0.06
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.threshold?.level).toBe(3);
      expect(result.akordBonus).toBe(78); // 0.06 * 1300
    });

    it('returns all zeros when hoursWorked is zero', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 0,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
      };
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.total).toBe(0);
      expect(result.productivity).toBeNull();
    });
  });

  describe('calculateMonthlyContract', () => {
    it('sums daily inputs and adds the custom bonuses total once', () => {
      const entries: ContractDailyInput[] = [
        { totalValue: 0, hoursWorked: 8, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0 },
        { totalValue: 0, hoursWorked: 8, nightHours: 2, overtimeDayHours: 1, overtimeNightHours: 0 },
      ];
      const result = service.calculateMonthlyContract(entries, baseSettings, 300);

      expect(result.totalHours).toBe(16);
      expect(result.totalNightHours).toBe(2);
      expect(result.totalOvertimeDayHours).toBe(1);
      expect(result.basePay).toBe(320); // 20 * 16
      expect(result.nightBonus).toBe(10); // 5 * 2
      expect(result.overtimeBonus).toBe(10); // 10 * 1
      expect(result.customBonusesTotal).toBe(300);
      expect(result.total).toBe(320 + 10 + 10 + 300);
    });
  });
});
```

- [ ] **Step 5: Run the tests to verify they fail**

Run: `cd server && npx jest calculation.service.spec.ts`
Expected: FAIL — `calculateDailyContract`/`calculateMonthlyContract` are not functions.

- [ ] **Step 6: Implement `calculateDailyContract` and `calculateMonthlyContract`**

Add to `server/src/calculation/calculation.service.ts` (inside `CalculationService`, and update the top-of-file import list to include `ContractCalcSettings`, `ContractDailyInput`):

```ts
  calculateDailyContract(
    input: ContractDailyInput,
    settings: ContractCalcSettings,
  ): DailyResult {
    const { totalValue, hoursWorked, nightHours, overtimeDayHours, overtimeNightHours } =
      input;

    if (!hoursWorked || hoursWorked <= 0) {
      return {
        productivity: null,
        threshold: null,
        basePay: 0,
        nightBonus: 0,
        housingBonus: 0,
        overtimeBonus: 0,
        akordBonus: 0,
        total: 0,
      };
    }

    const basePay = settings.grossRate * hoursWorked;
    const nightBonus = settings.nightBonusRate * nightHours;
    const overtimeBonus =
      settings.overtimeDayRate * overtimeDayHours +
      settings.overtimeNightRate * overtimeNightHours;

    const productivity = totalValue / hoursWorked;
    const threshold = this.findThreshold(productivity, settings.akordThresholds);
    const akordBonus = (threshold ? threshold.rate : 0) * totalValue;

    return {
      productivity,
      threshold,
      basePay: this.round(basePay),
      nightBonus: this.round(nightBonus),
      housingBonus: 0,
      overtimeBonus: this.round(overtimeBonus),
      akordBonus: this.round(akordBonus),
      total: this.round(basePay + nightBonus + overtimeBonus + akordBonus),
    };
  }

  calculateMonthlyContract(
    entries: ContractDailyInput[],
    settings: ContractCalcSettings,
    customBonusesTotal: number,
  ): MonthlySummary {
    const totalValue = entries.reduce((s, e) => s + e.totalValue, 0);
    const totalHours = entries.reduce((s, e) => s + e.hoursWorked, 0);
    const totalNightHours = entries.reduce((s, e) => s + e.nightHours, 0);
    const totalOvertimeDayHours = entries.reduce((s, e) => s + e.overtimeDayHours, 0);
    const totalOvertimeNightHours = entries.reduce((s, e) => s + e.overtimeNightHours, 0);

    const nightBonus = settings.nightBonusRate * totalNightHours;
    const overtimeBonus =
      settings.overtimeDayRate * totalOvertimeDayHours +
      settings.overtimeNightRate * totalOvertimeNightHours;

    if (totalHours <= 0) {
      return {
        totalValue,
        totalHours,
        totalNightHours,
        totalOvertimeDayHours,
        totalOvertimeNightHours,
        customBonusesTotal: this.round(customBonusesTotal),
        productivity: null,
        threshold: null,
        basePay: 0,
        nightBonus: this.round(nightBonus),
        housingBonus: 0,
        overtimeBonus: this.round(overtimeBonus),
        akordBonus: 0,
        total: this.round(nightBonus + overtimeBonus + customBonusesTotal),
      };
    }

    const basePay = settings.grossRate * totalHours;
    const productivity = totalValue / totalHours;
    const threshold = this.findThreshold(productivity, settings.akordThresholds);
    const akordBonus = (threshold ? threshold.rate : 0) * totalValue;

    return {
      totalValue,
      totalHours,
      totalNightHours,
      totalOvertimeDayHours,
      totalOvertimeNightHours,
      customBonusesTotal: this.round(customBonusesTotal),
      productivity,
      threshold,
      basePay: this.round(basePay),
      nightBonus: this.round(nightBonus),
      housingBonus: 0,
      overtimeBonus: this.round(overtimeBonus),
      akordBonus: this.round(akordBonus),
      total: this.round(
        basePay + nightBonus + overtimeBonus + akordBonus + customBonusesTotal,
      ),
    };
  }
```

- [ ] **Step 7: Run the tests to verify they pass**

Run: `cd server && npx jest calculation.service.spec.ts`
Expected: PASS — all 5 new tests green.

- [ ] **Step 8: Run the full server test suite**

Run: `cd server && npx jest`
Expected: PASS — no regression in any existing `.spec.ts` (in particular, any pre-existing test asserting an exact `DailyResult`/`MonthlySummary` object shape via `toEqual` rather than field-by-field `toBe` would need the two new zero fields; if any such test fails, add `overtimeBonus: 0, akordBonus: 0` — and for monthly, also the three new zero fields — to its expected object).

- [ ] **Step 9: Commit**

```bash
git add server/src/calculation
git commit -m "feat(calculation): add contract daily/monthly calculation methods"
```

---

### Task 9: `EntriesService` — dispatch by `employmentType`

**Files:**
- Modify: `server/src/entries/entries.service.ts`
- Modify: `server/src/entries/entries.module.ts`

**Interfaces:**
- Consumes: `ContractSettingsService.getForUser` (Task 7), `CalculationService.calculateDailyContract`/`calculateMonthlyContract` (Task 8), `UserSettings.employmentType` (Task 1).
- Produces: `EntriesService.getMonth` returns the same `{ days, monthly, widgets }` shape regardless of employment type.

- [ ] **Step 1: Inject `ContractSettingsService` and branch in `getMonth`**

Replace `server/src/entries/entries.service.ts` in full:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { DailyEntry } from './entities/daily-entry.entity';
import { CalculationService } from '../calculation/calculation.service';
import { SettingsService } from '../settings/settings.service';
import { ContractSettingsService } from '../contract-settings/contract-settings.service';
import { UpsertEntryDto } from './dto/upsert-entry.dto';
import {
  CalcSettings,
  ContractCalcSettings,
  ContractDailyInput,
  DailyInput,
} from '../calculation/calculation.types';
import { computeShift } from './shift-time.util';

@Injectable()
export class EntriesService {
  constructor(
    @InjectRepository(DailyEntry)
    private readonly entries: Repository<DailyEntry>,
    private readonly calc: CalculationService,
    private readonly settings: SettingsService,
    private readonly contractSettings: ContractSettingsService,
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

  private toContractCalcSettings(s: any): ContractCalcSettings {
    return {
      grossRate: Number(s.grossRate),
      nightBonusRate: Number(s.nightBonusRate),
      overtimeDayRate: Number(s.overtimeDayRate),
      overtimeNightRate: Number(s.overtimeNightRate),
      akordThresholds: (s.akordThresholds ?? []).map((t: any) => ({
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

  private toContractInput(e: DailyEntry): ContractDailyInput {
    return {
      totalValue: Number(e.totalValue),
      hoursWorked: Number(e.hoursWorked),
      nightHours: Number(e.nightHours),
      overtimeDayHours: Number(e.overtimeDayHours),
      overtimeNightHours: Number(e.overtimeNightHours),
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

    const userSettings = await this.settings.getForUser(userId);

    if (userSettings.employmentType === 'umowa_o_prace') {
      const contractSettings = this.toContractCalcSettings(
        await this.contractSettings.getForUser(userId),
      );
      const rawContractSettings = await this.contractSettings.getForUser(userId);
      const customBonusesTotal = (rawContractSettings.customBonuses ?? []).reduce(
        (sum, b) => sum + Number(b.amount),
        0,
      );
      const inputs = rows.map((r) => this.toContractInput(r));

      return {
        days: rows.map((row) => ({
          id: row.id,
          date: row.date,
          totalValue: Number(row.totalValue),
          hoursWorked: Number(row.hoursWorked),
          nightHours: Number(row.nightHours),
          overtimeDayHours: Number(row.overtimeDayHours),
          overtimeNightHours: Number(row.overtimeNightHours),
          startTime: row.startTime.slice(0, 5),
          endTime: row.endTime.slice(0, 5),
          result: this.calc.calculateDailyContract(
            this.toContractInput(row),
            contractSettings,
          ),
        })),
        monthly: this.calc.calculateMonthlyContract(
          inputs,
          contractSettings,
          customBonusesTotal,
        ),
        widgets: this.calc.calculateWidgets(
          inputs.map((i) => ({
            totalValue: i.totalValue,
            hoursWorked: i.hoursWorked,
            nightHours: i.nightHours,
          })),
          {
            paymentType: 'per_package',
            nightBonusEnabled: false,
            nightBonusRate: 0,
            housingBonusEnabled: false,
            housingBonusAmount: 0,
            thresholds: contractSettings.akordThresholds,
          },
        ),
      };
    }

    const settings = this.toCalcSettings(userSettings);
    const inputs = rows.map((r) => this.toInput(r));

    return {
      days: rows.map((row) => ({
        id: row.id,
        date: row.date,
        totalValue: Number(row.totalValue),
        hoursWorked: Number(row.hoursWorked),
        nightHours: Number(row.nightHours),
        overtimeDayHours: Number(row.overtimeDayHours),
        overtimeNightHours: Number(row.overtimeNightHours),
        startTime: row.startTime.slice(0, 5),
        endTime: row.endTime.slice(0, 5),
        result: this.calc.calculateDaily(this.toInput(row), settings),
      })),
      monthly: this.calc.calculateMonthly(inputs, settings),
      widgets: this.calc.calculateWidgets(inputs, settings),
    };
  }

  async upsert(userId: string, dto: UpsertEntryDto) {
    const { hoursWorked, nightHours, overtimeDayHours, overtimeNightHours } =
      computeShift(dto.startTime, dto.endTime);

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
    entity.overtimeDayHours = overtimeDayHours;
    entity.overtimeNightHours = overtimeNightHours;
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

Note: `getForUser` is called twice in the contract branch (once via `toContractCalcSettings`, once for `rawContractSettings`) purely to read `customBonuses` — this is a single extra in-memory DB round trip per month view, acceptable given `ContractSettings` is a small eagerly-loaded row; do not "optimize" this away by hand-rolling a second query shape, the existing `getForUser` is the module's one source of truth for that entity.

- [ ] **Step 2: Register `ContractSettingsModule` as a dependency of `EntriesModule`**

Read `server/src/entries/entries.module.ts` first to confirm its current `imports` array, then add `ContractSettingsModule` to it (alongside the existing `SettingsModule`), with the corresponding import statement `import { ContractSettingsModule } from '../contract-settings/contract-settings.module';`.

- [ ] **Step 3: Verify server typecheck and full test suite**

Run: `cd server && npx tsc --noEmit && npx jest`
Expected: no errors, all tests pass.

- [ ] **Step 4: Commit**

```bash
git add server/src/entries/entries.service.ts server/src/entries/entries.module.ts
git commit -m "feat(entries): dispatch monthly calculation by employmentType"
```

---

### Task 10: Client `entities/contract-settings` slice

**Files:**
- Create: `client/entities/contract-settings/model/types.ts`
- Create: `client/entities/contract-settings/api/contract-settings.ts`
- Create: `client/entities/contract-settings/api/useContractSettingsQuery.ts`
- Create: `client/entities/contract-settings/api/useUpdateContractSettingsMutation.ts`
- Create: `client/entities/contract-settings/api/useCreateCustomBonusMutation.ts`
- Create: `client/entities/contract-settings/api/useDeleteCustomBonusMutation.ts`
- Create: `client/entities/contract-settings/index.ts`

**Interfaces:**
- Consumes: `apiClient` (`@/shared/api/client`), `ThresholdDef`-shaped akord thresholds.
- Produces: `ContractSettings`, `CustomBonus`, `UpdateContractSettingsDto`, `CreateCustomBonusDto`; `useContractSettingsQuery`, `useUpdateContractSettingsMutation`, `useCreateCustomBonusMutation`, `useDeleteCustomBonusMutation`.

- [ ] **Step 1: Types**

`client/entities/contract-settings/model/types.ts`:

```ts
export interface AkordThreshold {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

export interface CustomBonus {
  id: string;
  name: string;
  amount: number;
}

export interface ContractSettings {
  grossRate: number;
  nightBonusRate: number;
  overtimeDayRate: number;
  overtimeNightRate: number;
  akordThresholds: AkordThreshold[];
  customBonuses: CustomBonus[];
}

export interface UpdateContractSettingsDto {
  grossRate?: number;
  nightBonusRate?: number;
  overtimeDayRate?: number;
  overtimeNightRate?: number;
  akordThresholds?: AkordThreshold[];
}

export interface CreateCustomBonusDto {
  name: string;
  amount: number;
}
```

- [ ] **Step 2: Request functions**

`client/entities/contract-settings/api/contract-settings.ts`:

```ts
import { apiClient } from '@/shared/api/client';
import type {
  ContractSettings,
  CreateCustomBonusDto,
  CustomBonus,
  UpdateContractSettingsDto,
} from '../model/types';

export async function getContractSettings(): Promise<ContractSettings> {
  const { data } = await apiClient.get<ContractSettings>('/contract-settings');
  return data;
}

export async function updateContractSettings(
  dto: UpdateContractSettingsDto,
): Promise<ContractSettings> {
  const { data } = await apiClient.put<ContractSettings>(
    '/contract-settings',
    dto,
  );
  return data;
}

export async function createCustomBonus(
  dto: CreateCustomBonusDto,
): Promise<CustomBonus> {
  const { data } = await apiClient.post<CustomBonus>(
    '/contract-settings/bonuses',
    dto,
  );
  return data;
}

export async function deleteCustomBonus(id: string): Promise<void> {
  await apiClient.delete(`/contract-settings/bonuses/${id}`);
}
```

- [ ] **Step 3: Query/mutation hooks**

`client/entities/contract-settings/api/useContractSettingsQuery.ts`:

```ts
import { useQuery } from '@tanstack/react-query';
import { getContractSettings } from './contract-settings';

export const contractSettingsQueryKey = ['contract-settings'] as const;

export function useContractSettingsQuery(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: contractSettingsQueryKey,
    queryFn: getContractSettings,
    enabled: options.enabled ?? true,
  });
}
```

`client/entities/contract-settings/api/useUpdateContractSettingsMutation.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateContractSettings } from './contract-settings';
import { contractSettingsQueryKey } from './useContractSettingsQuery';
import type { ContractSettings, UpdateContractSettingsDto } from '../model/types';

export function useUpdateContractSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateContractSettingsDto) => updateContractSettings(dto),
    onSuccess: (settings: ContractSettings) => {
      queryClient.setQueryData(contractSettingsQueryKey, settings);
    },
  });
}
```

`client/entities/contract-settings/api/useCreateCustomBonusMutation.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createCustomBonus } from './contract-settings';
import { contractSettingsQueryKey } from './useContractSettingsQuery';
import type { CreateCustomBonusDto } from '../model/types';

export function useCreateCustomBonusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateCustomBonusDto) => createCustomBonus(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractSettingsQueryKey });
    },
  });
}
```

`client/entities/contract-settings/api/useDeleteCustomBonusMutation.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteCustomBonus } from './contract-settings';
import { contractSettingsQueryKey } from './useContractSettingsQuery';

export function useDeleteCustomBonusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCustomBonus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractSettingsQueryKey });
    },
  });
}
```

- [ ] **Step 4: Public API**

`client/entities/contract-settings/index.ts`:

```ts
export {
  useContractSettingsQuery,
  contractSettingsQueryKey,
} from './api/useContractSettingsQuery';
export { useUpdateContractSettingsMutation } from './api/useUpdateContractSettingsMutation';
export { useCreateCustomBonusMutation } from './api/useCreateCustomBonusMutation';
export { useDeleteCustomBonusMutation } from './api/useDeleteCustomBonusMutation';
export type {
  AkordThreshold,
  CustomBonus,
  ContractSettings,
  UpdateContractSettingsDto,
  CreateCustomBonusDto,
} from './model/types';
```

- [ ] **Step 5: Verify client typecheck**

Run: `cd client && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add client/entities/contract-settings
git commit -m "feat(contract-settings): add client entity slice"
```

---

### Task 11: Extend `entities/entry` and `entities/settings` client types

**Files:**
- Modify: `client/entities/entry/model/types.ts`
- Modify: `client/entities/settings/model/types.ts` (employmentType already added in Task 1 — this task only touches `entry`)

**Interfaces:**
- Produces: `DailyResult`/`MonthlySummary` gain `overtimeBonus`, `akordBonus` (+ `MonthlySummary`: `totalOvertimeDayHours`, `totalOvertimeNightHours`, `customBonusesTotal`); `DailyEntryRow` gains `overtimeDayHours`, `overtimeNightHours`.

- [ ] **Step 1: Extend the types**

Replace `client/entities/entry/model/types.ts` in full:

```ts
import type { ThresholdDef, PaymentType } from '@/entities/settings';

export interface DailyResult {
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  total: number;
}

export interface MonthlySummary {
  totalValue: number;
  totalHours: number;
  totalNightHours: number;
  totalOvertimeDayHours: number;
  totalOvertimeNightHours: number;
  customBonusesTotal: number;
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  overtimeBonus: number;
  akordBonus: number;
  total: number;
}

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

export interface MonthResponse {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
  widgets: WidgetData;
}

export interface UpsertEntryDto {
  date: string;
  totalValue: number;
  startTime: string;
  endTime: string;
}
```

- [ ] **Step 2: Verify client typecheck**

Run: `cd client && npx tsc --noEmit`
Expected: errors will surface in `MonthTable.tsx`/`totals-row.tsx`/`BufferWidget.tsx`/`ThresholdWidget.tsx` only if they destructure `DailyResult`/`MonthlySummary` with excess-property checks (they don't — they read named fields) — expect **no new errors** at this step; the new fields are additive.

- [ ] **Step 3: Commit**

```bash
git add client/entities/entry/model/types.ts
git commit -m "feat(entry): extend DailyResult/MonthlySummary with overtime and akord fields"
```

---

### Task 12: Extract shared `ThresholdsFieldArray` (refactor, no behavior change)

**Files:**
- Create: `client/features/onboarding/ui/ThresholdsFieldArray.tsx`
- Create: `client/features/onboarding/ui/ThresholdsFieldArray.test.tsx`
- Modify: `client/features/onboarding/ui/OnboardingWizard.tsx`
- Modify: `client/features/onboarding/index.ts`
- Modify: `client/features/profile-form/ui/ProfileForm.tsx`

**Interfaces:**
- Produces: `ThresholdsFieldArray<T>` component — actually implemented as non-generic (react-hook-form's typed `control` doesn't generalize cleanly across two different form schemas), so it takes already-narrowed primitives instead: `{ fields: {id:string}[], onAdd: () => void, onRemove: (index:number) => void, canAddMore: boolean, renderMinInput, renderMaxInput, renderRateInput, title, description, levelLabel, minLabel, maxLabel, rateLabel, addLabel, maxReachedLabel, deleteLabel }`.

Rather than fighting react-hook-form's generics across two unrelated schemas (`thresholds` in one form, `akordThresholds` in another), the shared piece is the **presentational grid** only (labels row + per-row grid + add button), while each caller keeps owning its own `FormField` wiring (which needs the caller's own `control`). This is the smallest true duplication (the grid markup, repeated 2x today and about to become 4x) — extracting the whole `FormField`-wired row would require generic `Control<TFieldValues>` typing that adds more complexity than it removes.

- [ ] **Step 1: Write the component**

`client/features/onboarding/ui/ThresholdsFieldArray.tsx`:

```tsx
'use client';

import type { ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';

interface Props {
  rows: { id: string; renderMin: () => ReactNode; renderMax: () => ReactNode; renderRate: () => ReactNode }[];
  onRemove: (index: number) => void;
  onAdd: () => void;
  canAddMore: boolean;
  levelLabel: string;
  minLabel: string;
  maxLabel: string;
  rateLabel: string;
  addLabel: string;
  maxReachedLabel: string;
  deleteLabel: string;
}

export function ThresholdsFieldArray({
  rows,
  onRemove,
  onAdd,
  canAddMore,
  levelLabel,
  minLabel,
  maxLabel,
  rateLabel,
  addLabel,
  maxReachedLabel,
  deleteLabel,
}: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2rem] items-center gap-1.5 text-xs font-medium text-muted-foreground sm:gap-2">
        <span className="truncate">{levelLabel}</span>
        <span className="truncate">{minLabel}</span>
        <span className="truncate">{maxLabel}</span>
        <span className="truncate">{rateLabel}</span>
        <span />
      </div>
      {rows.map((row, index) => (
        <div key={row.id} className="space-y-1">
          <div className="grid grid-cols-[2rem_1fr_1fr_1fr_2rem] items-start gap-1.5 sm:gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-sm font-medium">
              {index + 1}
            </span>
            {row.renderMin()}
            {row.renderMax()}
            {row.renderRate()}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0"
              aria-label={deleteLabel}
              onClick={() => onRemove(index)}
              disabled={rows.length <= 1}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}
      {canAddMore ? (
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>
          {addLabel}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">{maxReachedLabel}</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Write a smoke test**

`client/features/onboarding/ui/ThresholdsFieldArray.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThresholdsFieldArray } from './ThresholdsFieldArray';

describe('ThresholdsFieldArray', () => {
  function renderComponent(overrides: Partial<Parameters<typeof ThresholdsFieldArray>[0]> = {}) {
    const onAdd = vi.fn();
    const onRemove = vi.fn();
    render(
      <ThresholdsFieldArray
        rows={[
          { id: '1', renderMin: () => <span>0</span>, renderMax: () => <span>10</span>, renderRate: () => <span>5</span> },
        ]}
        onRemove={onRemove}
        onAdd={onAdd}
        canAddMore
        levelLabel="Level"
        minLabel="Min"
        maxLabel="Max"
        rateLabel="Rate"
        addLabel="Add level"
        maxReachedLabel="Max reached"
        deleteLabel="Delete"
        {...overrides}
      />,
    );
    return { onAdd, onRemove };
  }

  it('renders one row per threshold and calls onAdd when the add button is clicked', async () => {
    const { onAdd } = renderComponent();
    await userEvent.click(screen.getByText('Add level'));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('shows the max-reached message instead of the add button when canAddMore is false', () => {
    renderComponent({ canAddMore: false });
    expect(screen.getByText('Max reached')).toBeInTheDocument();
    expect(screen.queryByText('Add level')).not.toBeInTheDocument();
  });

  it('disables delete when only one row remains', () => {
    renderComponent();
    expect(screen.getByLabelText('Delete')).toBeDisabled();
  });
});
```

- [ ] **Step 3: Run the new test**

Run: `cd client && npx vitest run ThresholdsFieldArray.test.tsx`
Expected: PASS — 3 tests green.

- [ ] **Step 4: Export it from `onboarding`'s public API**

In `client/features/onboarding/index.ts`, add: `export { ThresholdsFieldArray } from './ui/ThresholdsFieldArray';`

- [ ] **Step 5: Replace the inline threshold grid in `OnboardingWizard.tsx` (step 5 JSX) with the shared component**

In `client/features/onboarding/ui/OnboardingWizard.tsx`, inside the `step === 5` block, replace the entire `<CardContent className="space-y-3">...</CardContent>` body (the header row + `fields.map(...)` + add-button/max-reached block — lines 411–504 in the current file) with:

```tsx
                  <CardContent>
                    <ThresholdsFieldArray
                      rows={fields.map((field, index) => ({
                        id: field.id,
                        renderMin: () => (
                          <FormField
                            control={form.control}
                            name={`thresholds.${index}.minValue`}
                            render={({ field: f }) => (
                              <FormItem className="min-w-0 space-y-0">
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    className="px-2"
                                    {...f}
                                    value={(f.value as string | undefined) ?? ''}
                                    onChange={(e) => f.onChange(e.target.value)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ),
                        renderMax: () => (
                          <FormField
                            control={form.control}
                            name={`thresholds.${index}.maxValue`}
                            render={({ field: f }) => (
                              <FormItem className="min-w-0 space-y-0">
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    className="px-2"
                                    {...f}
                                    value={(f.value as string | undefined) ?? ''}
                                    onChange={(e) => f.onChange(e.target.value)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ),
                        renderRate: () => (
                          <FormField
                            control={form.control}
                            name={`thresholds.${index}.rate`}
                            render={({ field: f }) => (
                              <FormItem className="min-w-0 space-y-0">
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    className="px-2"
                                    {...f}
                                    value={(f.value as string | undefined) ?? ''}
                                    onChange={(e) => f.onChange(e.target.value)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ),
                      }))}
                      onRemove={removeThreshold}
                      onAdd={addThreshold}
                      canAddMore={fields.length < 12}
                      levelLabel={t('thresholdLevel')}
                      minLabel={t('thresholdMin')}
                      maxLabel={t('thresholdMax')}
                      rateLabel={t('thresholdRate')}
                      addLabel={t('addThreshold')}
                      maxReachedLabel={t('maxThresholdsReached')}
                      deleteLabel={tCommon('delete')}
                    />
                  </CardContent>
```

Add the import `import { ThresholdsFieldArray } from './ThresholdsFieldArray';` at the top of `OnboardingWizard.tsx`. Remove the now-unused `Trash2` import if nothing else in the file uses it (check before removing).

- [ ] **Step 6: Apply the identical replacement in `ProfileForm.tsx`**

Repeat Step 5's replacement for the equivalent block in `client/features/profile-form/ui/ProfileForm.tsx` (the `<div className="space-y-3">` block under `{t('thresholdsSection')}`, lines 404–504 in the current file), using `tOnboarding(...)` for the shared labels (matching the file's existing convention of reusing onboarding's translation keys) and importing `ThresholdsFieldArray` from `@/features/onboarding`.

- [ ] **Step 7: Manually verify the onboarding and profile threshold tables still work**

Run the client dev server (`cd client && npm run dev`), sign up a new zlecenie test user, and click through to onboarding step 5 — confirm you can still add/remove/edit threshold rows exactly as before. Then open `/profile` and confirm the thresholds section behaves identically.

- [ ] **Step 8: Run the client test suite**

Run: `cd client && npx vitest run`
Expected: PASS — no regressions.

- [ ] **Step 9: Commit**

```bash
git add client/features/onboarding client/features/profile-form/ui/ProfileForm.tsx
git commit -m "refactor(onboarding): extract shared ThresholdsFieldArray grid"
```

---

### Task 13: Onboarding — employment type step + umowa o pracę steps

**Files:**
- Modify: `client/features/onboarding/ui/OnboardingWizard.tsx`
- Modify: `client/messages/{uk,en,pl,ro}.json`

**Interfaces:**
- Consumes: `EmploymentType` (`@/entities/settings`), `useUpdateContractSettingsMutation` (`@/entities/contract-settings`), `ThresholdsFieldArray` (Task 12).
- Produces: onboarding collects `employmentType`; when `umowa_o_prace`, also submits `ContractSettings` via `useUpdateContractSettingsMutation` before completing onboarding.

- [ ] **Step 1: Add the new translation keys to all four locale files**

Add to the `onboarding` section of `client/messages/uk.json` (after `finishButton`, before the closing `}`— actually insert these as new keys anywhere inside the `onboarding` object; exact position doesn't matter to next-intl):

```json
    "employmentTypeTitle": "Тип працевлаштування",
    "employmentTypeDescription": "Оберіть, на яких умовах ви працюєте.",
    "employmentTypeZlecenie": "Зліценя",
    "employmentTypeUmowaOPrace": "Умова о праце",
    "contractRateTitle": "Ставка та нічна доплата",
    "contractRateDescription": "Вкажіть погодинну ставку брутто та доплату за нічні години.",
    "grossRateLabel": "Ставка брутто за годину (PLN)",
    "contractNightBonusRateLabel": "Доплата за нічну годину (PLN)",
    "contractOvertimeTitle": "Надгодини",
    "contractOvertimeDescription": "Вкажіть доплату за надгодини — окремо для денних і нічних.",
    "overtimeDayRateLabel": "Доплата за денну надгодину (PLN)",
    "overtimeNightRateLabel": "Доплата за нічну надгодину (PLN)",
    "akordThresholdsTitle": "Таблиця акордових порогів",
    "akordThresholdsDescription": "Додайте до 12 порогів видайності — ставка нараховується за кожен виконаний пункт."
```

Add the same keys to `client/messages/en.json`:

```json
    "employmentTypeTitle": "Employment type",
    "employmentTypeDescription": "Choose the terms of your employment.",
    "employmentTypeZlecenie": "Zlecenie",
    "employmentTypeUmowaOPrace": "Umowa o pracę",
    "contractRateTitle": "Rate and night bonus",
    "contractRateDescription": "Enter your gross hourly rate and the night hour surcharge.",
    "grossRateLabel": "Gross hourly rate (PLN)",
    "contractNightBonusRateLabel": "Night hour surcharge (PLN)",
    "contractOvertimeTitle": "Overtime",
    "contractOvertimeDescription": "Enter the overtime surcharge — separately for day and night.",
    "overtimeDayRateLabel": "Day overtime surcharge (PLN)",
    "overtimeNightRateLabel": "Night overtime surcharge (PLN)",
    "akordThresholdsTitle": "Akord threshold table",
    "akordThresholdsDescription": "Add up to 12 productivity thresholds — the rate is paid per unit produced."
```

Add to `client/messages/pl.json`:

```json
    "employmentTypeTitle": "Rodzaj zatrudnienia",
    "employmentTypeDescription": "Wybierz, na jakich warunkach pracujesz.",
    "employmentTypeZlecenie": "Zlecenie",
    "employmentTypeUmowaOPrace": "Umowa o pracę",
    "contractRateTitle": "Stawka i dodatek nocny",
    "contractRateDescription": "Podaj stawkę brutto za godzinę oraz dopłatę za godziny nocne.",
    "grossRateLabel": "Stawka brutto za godzinę (PLN)",
    "contractNightBonusRateLabel": "Dopłata za godzinę nocną (PLN)",
    "contractOvertimeTitle": "Nadgodziny",
    "contractOvertimeDescription": "Podaj dopłatę za nadgodziny — osobno dzienne i nocne.",
    "overtimeDayRateLabel": "Dopłata za nadgodzinę dzienną (PLN)",
    "overtimeNightRateLabel": "Dopłata za nadgodzinę nocną (PLN)",
    "akordThresholdsTitle": "Tabela progów akordowych",
    "akordThresholdsDescription": "Dodaj do 12 progów wydajności — stawka jest naliczana za każdy wykonany punkt."
```

Add to `client/messages/ro.json`:

```json
    "employmentTypeTitle": "Tipul de angajare",
    "employmentTypeDescription": "Alege condițiile în care lucrezi.",
    "employmentTypeZlecenie": "Zlecenie",
    "employmentTypeUmowaOPrace": "Umowa o pracę",
    "contractRateTitle": "Tarif și bonus de noapte",
    "contractRateDescription": "Introdu tariful orar brut și suplimentul pentru orele de noapte.",
    "grossRateLabel": "Tarif orar brut (PLN)",
    "contractNightBonusRateLabel": "Supliment pentru ora de noapte (PLN)",
    "contractOvertimeTitle": "Ore suplimentare",
    "contractOvertimeDescription": "Introdu suplimentul pentru orele suplimentare — separat pentru zi și noapte.",
    "overtimeDayRateLabel": "Supliment oră suplimentară de zi (PLN)",
    "overtimeNightRateLabel": "Supliment oră suplimentară de noapte (PLN)",
    "akordThresholdsTitle": "Tabel de praguri acord",
    "akordThresholdsDescription": "Adaugă până la 12 praguri de productivitate — tariful se plătește pentru fiecare unitate produsă."
```

- [ ] **Step 2: Add employment-type state, contract schema, and the new step-0 UI**

In `client/features/onboarding/ui/OnboardingWizard.tsx`:

1. Add imports:
```ts
import type { EmploymentType } from '@/entities/settings';
import { useUpdateContractSettingsMutation } from '@/entities/contract-settings';
```

2. Add contract-side field schema next to the existing `thresholdSchema` (before `const schema = z.object({...})`):
```ts
  const akordThresholdSchema = thresholdSchema; // identical shape, reused as-is
```

3. Add a second zod schema for the contract path, defined alongside the existing `schema`:
```ts
  const contractSchema = z.object({
    grossRate: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
      z.number().min(0, tv('nonNegative')),
    ),
    nightBonusRate: optionalNumber({ number: tv('number') }),
    overtimeDayRate: optionalNumber({ number: tv('number') }),
    overtimeNightRate: optionalNumber({ number: tv('number') }),
    akordThresholds: z.array(akordThresholdSchema).min(1),
  });
  type ContractFormInput = z.input<typeof contractSchema>;
  type ContractFormOutput = z.output<typeof contractSchema>;
```

4. Add employment type state (near the existing `const [step, setStep] = useState(1);`):
```ts
  const [employmentType, setEmploymentType] = useState<EmploymentType>('zlecenie');
```

5. Add a second `useForm` for the contract path (next to the existing `const form = useForm<FormInput>({...})`):
```ts
  const contractForm = useForm<ContractFormInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(contractSchema) as any,
    defaultValues: {
      grossRate: '' as unknown as undefined,
      nightBonusRate: '' as unknown as undefined,
      overtimeDayRate: '' as unknown as undefined,
      overtimeNightRate: '' as unknown as undefined,
      akordThresholds: [
        { level: 1, minValue: '0' as unknown as undefined, maxValue: '99.99' as unknown as undefined, rate: '0' as unknown as undefined },
        { level: 2, minValue: '100' as unknown as undefined, maxValue: '149.99' as unknown as undefined, rate: '0.05' as unknown as undefined },
        { level: 3, minValue: '150' as unknown as undefined, maxValue: '999999' as unknown as undefined, rate: '0.06' as unknown as undefined },
      ],
    },
  });
  const {
    fields: akordFields,
    append: appendAkord,
    remove: removeAkordField,
  } = useFieldArray({ control: contractForm.control, name: 'akordThresholds' });

  function addAkordThreshold() {
    const current = contractForm.getValues('akordThresholds');
    if (current.length >= 12) return;
    const last = current[current.length - 1];
    const lastMax = last ? Number(last.maxValue) : 0;
    appendAkord({
      level: current.length + 1,
      minValue: String(lastMax + 0.01) as unknown as undefined,
      maxValue: String(lastMax + 10) as unknown as undefined,
      rate: '0' as unknown as undefined,
    });
  }

  function removeAkordThreshold(index: number) {
    removeAkordField(index);
    setTimeout(() => {
      const updated = contractForm.getValues('akordThresholds');
      updated.forEach((_, i) => {
        contractForm.setValue(`akordThresholds.${i}.level`, i + 1, { shouldValidate: false });
      });
    }, 0);
  }

  const updateContractSettingsMutation = useUpdateContractSettingsMutation();
```

6. Make `TOTAL_STEPS` dynamic — replace the top-level `const TOTAL_STEPS = 5;` with a computed value inside the component (since it now depends on `employmentType` state):
```ts
  const TOTAL_STEPS = employmentType === 'zlecenie' ? 6 : 4;
```
(Remove the old module-level `const TOTAL_STEPS = 5;` line entirely — it must not shadow this one.)

7. Renumber the existing zlecenie steps: every `step === 1` through `step === 5` condition becomes `step === 2` through `step === 6` (shift by one, since step 1 is now the new employment-type step). Do this by changing each `{step === N && (` to `{step === N + 1 && (` for N = 1..5, in order from the bottom of the file upward (to avoid double-shifting).

8. Add the new step-1 JSX (employment type choice) as the first block inside the `<AnimatePresence>`, before the (renumbered) former step 1:
```tsx
              {step === 1 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('employmentTypeTitle')}</CardTitle>
                    <CardDescription>{t('employmentTypeDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex gap-3">
                    <Button
                      type="button"
                      variant={employmentType === 'zlecenie' ? 'default' : 'outline'}
                      onClick={() => setEmploymentType('zlecenie')}
                    >
                      {t('employmentTypeZlecenie')}
                    </Button>
                    <Button
                      type="button"
                      variant={employmentType === 'umowa_o_prace' ? 'default' : 'outline'}
                      onClick={() => setEmploymentType('umowa_o_prace')}
                    >
                      {t('employmentTypeUmowaOPrace')}
                    </Button>
                  </CardContent>
                </>
              )}
```

9. Add the three contract-only steps (2, 3, 4) — inserted as alternatives that only render `{employmentType === 'umowa_o_prace' && step === N && (...)}`, right after the step-1 block:
```tsx
              {employmentType === 'umowa_o_prace' && step === 2 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('contractRateTitle')}</CardTitle>
                    <CardDescription>{t('contractRateDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <FormField
                      control={contractForm.control}
                      name="grossRate"
                      render={({ field }) => (
                        <FormItem>
                          <Label htmlFor="gross-rate">{t('grossRateLabel')}</Label>
                          <FormControl>
                            <Input
                              id="gross-rate"
                              type="number"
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
                      control={contractForm.control}
                      name="nightBonusRate"
                      render={({ field }) => (
                        <FormItem>
                          <Label htmlFor="contract-night-bonus-rate">
                            {t('contractNightBonusRateLabel')}
                          </Label>
                          <FormControl>
                            <Input
                              id="contract-night-bonus-rate"
                              type="number"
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
                  </CardContent>
                </>
              )}

              {employmentType === 'umowa_o_prace' && step === 3 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('contractOvertimeTitle')}</CardTitle>
                    <CardDescription>{t('contractOvertimeDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 sm:space-y-4">
                    <FormField
                      control={contractForm.control}
                      name="overtimeDayRate"
                      render={({ field }) => (
                        <FormItem>
                          <Label htmlFor="overtime-day-rate">{t('overtimeDayRateLabel')}</Label>
                          <FormControl>
                            <Input
                              id="overtime-day-rate"
                              type="number"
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
                      control={contractForm.control}
                      name="overtimeNightRate"
                      render={({ field }) => (
                        <FormItem>
                          <Label htmlFor="overtime-night-rate">{t('overtimeNightRateLabel')}</Label>
                          <FormControl>
                            <Input
                              id="overtime-night-rate"
                              type="number"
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
                  </CardContent>
                </>
              )}

              {employmentType === 'umowa_o_prace' && step === 4 && (
                <>
                  <CardHeader>
                    <CardTitle>{t('akordThresholdsTitle')}</CardTitle>
                    <CardDescription>{t('akordThresholdsDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ThresholdsFieldArray
                      rows={akordFields.map((field, index) => ({
                        id: field.id,
                        renderMin: () => (
                          <FormField
                            control={contractForm.control}
                            name={`akordThresholds.${index}.minValue`}
                            render={({ field: f }) => (
                              <FormItem className="min-w-0 space-y-0">
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    className="px-2"
                                    {...f}
                                    value={(f.value as string | undefined) ?? ''}
                                    onChange={(e) => f.onChange(e.target.value)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ),
                        renderMax: () => (
                          <FormField
                            control={contractForm.control}
                            name={`akordThresholds.${index}.maxValue`}
                            render={({ field: f }) => (
                              <FormItem className="min-w-0 space-y-0">
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    className="px-2"
                                    {...f}
                                    value={(f.value as string | undefined) ?? ''}
                                    onChange={(e) => f.onChange(e.target.value)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ),
                        renderRate: () => (
                          <FormField
                            control={contractForm.control}
                            name={`akordThresholds.${index}.rate`}
                            render={({ field: f }) => (
                              <FormItem className="min-w-0 space-y-0">
                                <FormControl>
                                  <Input
                                    type="number"
                                    step="0.0001"
                                    className="px-2"
                                    {...f}
                                    value={(f.value as string | undefined) ?? ''}
                                    onChange={(e) => f.onChange(e.target.value)}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        ),
                      }))}
                      onRemove={removeAkordThreshold}
                      onAdd={addAkordThreshold}
                      canAddMore={akordFields.length < 12}
                      levelLabel={t('thresholdLevel')}
                      minLabel={t('thresholdMin')}
                      maxLabel={t('thresholdMax')}
                      rateLabel={t('thresholdRate')}
                      addLabel={t('addThreshold')}
                      maxReachedLabel={t('maxThresholdsReached')}
                      deleteLabel={tCommon('delete')}
                    />
                  </CardContent>
                </>
              )}
```

Add the import `import { ThresholdsFieldArray } from './ThresholdsFieldArray';` if not already added by Task 12.

- [ ] **Step 3: Wire submission — branch on `employmentType` in `onValid`/finish handler**

The final step's submit button currently calls `form.handleSubmit(onValid)`. Since there are now two independent forms, replace the finish button's `onClick` (in the `<CardContent className="flex justify-between border-t ...">` footer) with a single async handler that validates and submits the active form:

```tsx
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
```

Add the new submit handler next to the existing `onValid`:

```ts
  async function onValidContract(raw: ContractFormInput) {
    const data = raw as unknown as ContractFormOutput;
    setSubmitting(true);
    try {
      await updateSettingsMutation.mutateAsync({ employmentType: 'umowa_o_prace' });
      await updateContractSettingsMutation.mutateAsync({
        grossRate: data.grossRate,
        nightBonusRate: data.nightBonusRate ?? 0,
        overtimeDayRate: data.overtimeDayRate ?? 0,
        overtimeNightRate: data.overtimeNightRate ?? 0,
        akordThresholds: data.akordThresholds.map((th, i) => ({
          level: i + 1,
          minValue: th.minValue,
          maxValue: th.maxValue,
          rate: th.rate,
        })),
      });
      await completeOnboardingMutation.mutateAsync();
      await queryClient.invalidateQueries({ queryKey: meQueryKey });
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }
```

Also update the existing `onValid` (zlecenie path) to explicitly send `employmentType: 'zlecenie'` in its `dto`, so switching back and forth during the same onboarding session (before submit) is captured correctly:

```ts
      const dto: UpdateSettingsDto = {
        employmentType: 'zlecenie',
        productivityMeasure: data.productivityMeasure as ProductivityMeasure,
        // ...unchanged...
```

- [ ] **Step 4: Manual verification**

Run `cd client && npm run dev`, register a fresh test account, choose "Umowa o pracę" at step 1, fill in the 3 contract steps, finish, and confirm you land on `/dashboard` without errors. Repeat once choosing "Zlecenie" to confirm the original flow is unaffected.

- [ ] **Step 5: Run client test suite and typecheck**

Run: `cd client && npx tsc --noEmit && npx vitest run`
Expected: no errors, no regressions.

- [ ] **Step 6: Commit**

```bash
git add client/features/onboarding client/messages
git commit -m "feat(onboarding): add employment type step and umowa o pracę setup flow"
```

---

### Task 14: Profile — employment type switch + branched settings section

**Files:**
- Modify: `client/features/profile-form/ui/ProfileForm.tsx`
- Modify: `client/messages/{uk,en,pl,ro}.json`

**Interfaces:**
- Consumes: `useContractSettingsQuery`/`useUpdateContractSettingsMutation` (Task 10), `ThresholdsFieldArray` (Task 12).
- Produces: profile page lets the user switch `employmentType` and edit the settings for whichever type is active.

- [ ] **Step 1: Add the new translation key to all four locale files**

Add to the `profile` section of each of `uk.json`/`en.json`/`pl.json`/`ro.json`:

uk: `"employmentTypeLabel": "Тип працевлаштування",`
en: `"employmentTypeLabel": "Employment type",`
pl: `"employmentTypeLabel": "Rodzaj zatrudnienia",`
ro: `"employmentTypeLabel": "Tipul de angajare",`

- [ ] **Step 2: Add a second form for contract settings, mirroring `OnboardingWizard`'s `contractForm`**

In `client/features/profile-form/ui/ProfileForm.tsx`:

1. Add imports:
```ts
import type { EmploymentType } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
```

2. Add the contract zod schema (identical to `OnboardingWizard`'s `contractSchema` — reuse the same `thresholdSchema` shape already in this file for `akordThresholdSchema`), the `contractForm` (same shape as Task 13 Step 2.5, but with `defaultValues` all empty since it will be `form.reset()` from the query, matching how the existing `form` is populated), and the `akordFields`/`appendAkord`/`removeAkordField`/`addAkordThreshold`/`removeAkordThreshold` helpers — copy verbatim from `OnboardingWizard.tsx` (same field names, same logic; this is intentionally the one piece of duplication the plan accepts, since these two forms are submitted through entirely different flows — onboarding finishes once, profile saves repeatedly — and forcing them through one shared hook would need a generic `Control<T>` abstraction that isn't worth it for ~30 lines used in exactly two places).

3. Add `const contractSettingsQuery = useContractSettingsQuery({ enabled: settingsQuery.data?.employmentType === 'umowa_o_prace' });` and `const updateContractSettingsMutation = useUpdateContractSettingsMutation();`.

4. Add a `useEffect` mirroring the existing settings-reset effect, resetting `contractForm` from `contractSettingsQuery.data` when it loads (same pattern as the existing `useEffect(() => { if (!settingsQuery.data) return; ... }, [settingsQuery.data])`).

- [ ] **Step 3: Render the employment type switch and branch the settings card body**

Add, right after the opening `<CardHeader><CardTitle>{t('settingsSection')}</CardTitle></CardHeader>`:

```tsx
            <CardContent className="space-y-2 border-b pb-4">
              <Label>{t('employmentTypeLabel')}</Label>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant={
                    settingsQuery.data?.employmentType !== 'umowa_o_prace' ? 'default' : 'outline'
                  }
                  onClick={() => updateSettingsMutation.mutate({ employmentType: 'zlecenie' })}
                >
                  {tOnboarding('employmentTypeZlecenie')}
                </Button>
                <Button
                  type="button"
                  variant={settingsQuery.data?.employmentType === 'umowa_o_prace' ? 'default' : 'outline'}
                  onClick={() => updateSettingsMutation.mutate({ employmentType: 'umowa_o_prace' })}
                >
                  {tOnboarding('employmentTypeUmowaOPrace')}
                </Button>
              </div>
            </CardContent>
```

(Switching is immediate — a single `updateSettingsMutation.mutate` call, no separate confirm step, since the feature spec confirmed employment type is freely changeable.)

Then wrap the existing zlecenie-specific `CardContent` (measure/payment/night/housing/thresholds) in a condition, and add the umowa_o_prace branch as a sibling:

```tsx
            {settingsQuery.data?.employmentType !== 'umowa_o_prace' ? (
              <CardContent className="space-y-4 sm:space-y-6">
                {/* ...existing zlecenie fields, unchanged... */}
              </CardContent>
            ) : (
              <CardContent className="space-y-4 sm:space-y-6">
                <FormField
                  control={contractForm.control}
                  name="grossRate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-gross-rate">{tOnboarding('grossRateLabel')}</Label>
                      <FormControl>
                        <Input
                          id="profile-gross-rate"
                          type="number"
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
                  control={contractForm.control}
                  name="nightBonusRate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-contract-night-rate">
                        {tOnboarding('contractNightBonusRateLabel')}
                      </Label>
                      <FormControl>
                        <Input
                          id="profile-contract-night-rate"
                          type="number"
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
                  control={contractForm.control}
                  name="overtimeDayRate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-overtime-day-rate">
                        {tOnboarding('overtimeDayRateLabel')}
                      </Label>
                      <FormControl>
                        <Input
                          id="profile-overtime-day-rate"
                          type="number"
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
                  control={contractForm.control}
                  name="overtimeNightRate"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-overtime-night-rate">
                        {tOnboarding('overtimeNightRateLabel')}
                      </Label>
                      <FormControl>
                        <Input
                          id="profile-overtime-night-rate"
                          type="number"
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
                <div className="space-y-2">
                  <Label>{tOnboarding('akordThresholdsTitle')}</Label>
                  <ThresholdsFieldArray
                    rows={akordFields.map((field, index) => ({
                      id: field.id,
                      renderMin: () => (
                        <FormField
                          control={contractForm.control}
                          name={`akordThresholds.${index}.minValue`}
                          render={({ field: f }) => (
                            <FormItem className="min-w-0 space-y-0">
                              <FormControl>
                                <Input type="number" step="0.01" className="px-2" {...f} value={(f.value as string | undefined) ?? ''} onChange={(e) => f.onChange(e.target.value)} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ),
                      renderMax: () => (
                        <FormField
                          control={contractForm.control}
                          name={`akordThresholds.${index}.maxValue`}
                          render={({ field: f }) => (
                            <FormItem className="min-w-0 space-y-0">
                              <FormControl>
                                <Input type="number" step="0.01" className="px-2" {...f} value={(f.value as string | undefined) ?? ''} onChange={(e) => f.onChange(e.target.value)} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ),
                      renderRate: () => (
                        <FormField
                          control={contractForm.control}
                          name={`akordThresholds.${index}.rate`}
                          render={({ field: f }) => (
                            <FormItem className="min-w-0 space-y-0">
                              <FormControl>
                                <Input type="number" step="0.0001" className="px-2" {...f} value={(f.value as string | undefined) ?? ''} onChange={(e) => f.onChange(e.target.value)} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ),
                    }))}
                    onRemove={removeAkordThreshold}
                    onAdd={addAkordThreshold}
                    canAddMore={akordFields.length < 12}
                    levelLabel={tOnboarding('thresholdLevel')}
                    minLabel={tOnboarding('thresholdMin')}
                    maxLabel={tOnboarding('thresholdMax')}
                    rateLabel={tOnboarding('thresholdRate')}
                    addLabel={tOnboarding('addThreshold')}
                    maxReachedLabel={tOnboarding('maxThresholdsReached')}
                    deleteLabel={tCommon('delete')}
                  />
                </div>
              </CardContent>
            )}
```

Give the contract branch its own submit button (the existing footer `<CardContent className="border-t ...">` with the `{t('saveButton')}` button should call `contractForm.handleSubmit(onValidContract)` when `employmentType === 'umowa_o_prace'`, mirroring the ternary used in `OnboardingWizard`'s finish button in Task 13 Step 3). Add the corresponding `onValidContract` handler (same body as `updateContractSettingsMutation.mutateAsync(...)` + `toast.success(t('saveSuccess'))`/`toast.error(t('saveError'))` in a try/catch, matching this file's existing `onValid`'s toast pattern).

- [ ] **Step 4: Manual verification**

Run `cd client && npm run dev`, open `/profile` for a zlecenie test user, switch to "Umowa o pracę", fill and save the contract fields, reload the page, and confirm the values persist and the switch stays on "Umowa o pracę".

- [ ] **Step 5: Run client test suite and typecheck**

Run: `cd client && npx tsc --noEmit && npx vitest run`
Expected: no errors, no regressions.

- [ ] **Step 6: Commit**

```bash
git add client/features/profile-form client/messages
git commit -m "feat(profile): add employment type switch and contract settings section"
```

---

### Task 15: Custom bonuses — `useCustomBonuses` hook + `CustomBonusesSection`

**Files:**
- Create: `client/features/profile-form/model/useCustomBonuses.ts`
- Create: `client/features/profile-form/model/useCustomBonuses.test.ts`
- Create: `client/features/profile-form/ui/CustomBonusesSection.tsx`
- Modify: `client/features/profile-form/ui/ProfileForm.tsx`
- Modify: `client/messages/{uk,en,pl,ro}.json`

**Interfaces:**
- Consumes: `useContractSettingsQuery`, `useCreateCustomBonusMutation`, `useDeleteCustomBonusMutation` (Task 10).
- Produces: `useCustomBonuses(): { bonuses: CustomBonus[], addBonus: (name: string, amount: number) => void, removeBonus: (id: string) => void, isAdding: boolean }`.

- [ ] **Step 1: Add translation keys to all four locale files**

Add to the `profile` section of each locale file:

uk:
```json
    "customBonusesSection": "Мої премії",
    "customBonusNameLabel": "Назва премії",
    "customBonusAmountLabel": "Сума (PLN)",
    "addBonusButton": "Додати премію",
    "noCustomBonuses": "Немає доданих премій"
```
en:
```json
    "customBonusesSection": "My bonuses",
    "customBonusNameLabel": "Bonus name",
    "customBonusAmountLabel": "Amount (PLN)",
    "addBonusButton": "Add bonus",
    "noCustomBonuses": "No bonuses added"
```
pl:
```json
    "customBonusesSection": "Moje premie",
    "customBonusNameLabel": "Nazwa premii",
    "customBonusAmountLabel": "Kwota (PLN)",
    "addBonusButton": "Dodaj premię",
    "noCustomBonuses": "Brak dodanych premii"
```
ro:
```json
    "customBonusesSection": "Bonusurile mele",
    "customBonusNameLabel": "Numele bonusului",
    "customBonusAmountLabel": "Sumă (PLN)",
    "addBonusButton": "Adaugă bonus",
    "noCustomBonuses": "Niciun bonus adăugat"
```

- [ ] **Step 2: Write the failing hook test**

`client/features/profile-form/model/useCustomBonuses.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useCustomBonuses } from './useCustomBonuses';
import * as contractSettingsApi from '@/entities/contract-settings';

vi.mock('@/entities/contract-settings', async () => {
  const actual = await vi.importActual<typeof contractSettingsApi>(
    '@/entities/contract-settings',
  );
  return {
    ...actual,
    useContractSettingsQuery: vi.fn(),
    useCreateCustomBonusMutation: vi.fn(),
    useDeleteCustomBonusMutation: vi.fn(),
  };
});

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

describe('useCustomBonuses', () => {
  beforeEach(() => {
    vi.mocked(contractSettingsApi.useContractSettingsQuery).mockReturnValue({
      data: { customBonuses: [{ id: 'b1', name: 'Holiday', amount: 200 }] },
    } as any);
  });

  it('exposes the current list of bonuses', () => {
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue({
      mutate: vi.fn(),
    } as any);

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });
    expect(result.current.bonuses).toEqual([{ id: 'b1', name: 'Holiday', amount: 200 }]);
  });

  it('calls the create mutation with a trimmed name and numeric amount', () => {
    const mutate = vi.fn();
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue({
      mutate,
      isPending: false,
    } as any);
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue({
      mutate: vi.fn(),
    } as any);

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });
    act(() => result.current.addBonus('  Christmas bonus  ', 300));

    expect(mutate).toHaveBeenCalledWith({ name: 'Christmas bonus', amount: 300 });
  });

  it('calls the delete mutation with the bonus id', () => {
    const mutate = vi.fn();
    vi.mocked(contractSettingsApi.useCreateCustomBonusMutation).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);
    vi.mocked(contractSettingsApi.useDeleteCustomBonusMutation).mockReturnValue({
      mutate,
    } as any);

    const { result } = renderHook(() => useCustomBonuses(), { wrapper });
    act(() => result.current.removeBonus('b1'));

    expect(mutate).toHaveBeenCalledWith('b1');
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `cd client && npx vitest run useCustomBonuses.test.ts`
Expected: FAIL — `./useCustomBonuses` module does not exist yet.

- [ ] **Step 4: Implement the hook**

`client/features/profile-form/model/useCustomBonuses.ts`:

```ts
import { useCallback } from 'react';
import {
  useContractSettingsQuery,
  useCreateCustomBonusMutation,
  useDeleteCustomBonusMutation,
  type CustomBonus,
} from '@/entities/contract-settings';

interface UseCustomBonusesResult {
  bonuses: CustomBonus[];
  addBonus: (name: string, amount: number) => void;
  removeBonus: (id: string) => void;
  isAdding: boolean;
}

export function useCustomBonuses(): UseCustomBonusesResult {
  const contractSettingsQuery = useContractSettingsQuery();
  const createMutation = useCreateCustomBonusMutation();
  const deleteMutation = useDeleteCustomBonusMutation();

  const addBonus = useCallback(
    (name: string, amount: number) => {
      createMutation.mutate({ name: name.trim(), amount });
    },
    [createMutation],
  );

  const removeBonus = useCallback(
    (id: string) => {
      deleteMutation.mutate(id);
    },
    [deleteMutation],
  );

  return {
    bonuses: contractSettingsQuery.data?.customBonuses ?? [],
    addBonus,
    removeBonus,
    isAdding: createMutation.isPending,
  };
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `cd client && npx vitest run useCustomBonuses.test.ts`
Expected: PASS — 3 tests green.

- [ ] **Step 6: Build the UI component**

`client/features/profile-form/ui/CustomBonusesSection.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Trash2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { formatAmount } from '@/shared/lib/format';
import { useCustomBonuses } from '../model/useCustomBonuses';

export function CustomBonusesSection() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const { bonuses, addBonus, removeBonus, isAdding } = useCustomBonuses();

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');

  function handleAdd() {
    const parsedAmount = Number(amount);
    if (!name.trim() || Number.isNaN(parsedAmount)) return;
    addBonus(name, parsedAmount);
    setName('');
    setAmount('');
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('customBonusesSection')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {bonuses.length === 0 ? (
          <p className="text-xs text-muted-foreground sm:text-sm">
            {t('noCustomBonuses')}
          </p>
        ) : (
          <ul className="space-y-2">
            {bonuses.map((bonus) => (
              <li key={bonus.id} className="flex items-center justify-between gap-2 text-sm">
                <span>{bonus.name}</span>
                <span className="flex items-center gap-2">
                  {formatAmount(bonus.amount)}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={tCommon('delete')}
                    onClick={() => removeBonus(bonus.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex items-end gap-2 border-t pt-3">
          <div className="flex-1 space-y-1">
            <Label htmlFor="custom-bonus-name">{t('customBonusNameLabel')}</Label>
            <Input
              id="custom-bonus-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="w-28 space-y-1">
            <Label htmlFor="custom-bonus-amount">{t('customBonusAmountLabel')}</Label>
            <Input
              id="custom-bonus-amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <Button type="button" onClick={handleAdd} disabled={isAdding}>
            {t('addBonusButton')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 7: Render it in `ProfileForm`, only for `umowa_o_prace`**

In `client/features/profile-form/ui/ProfileForm.tsx`, add the import `import { CustomBonusesSection } from './CustomBonusesSection';`, and render `{settingsQuery.data?.employmentType === 'umowa_o_prace' && <CustomBonusesSection />}` as a sibling `Card` — placed right after the settings-section `Card` and before the danger-zone `Card`.

- [ ] **Step 8: Manual verification**

With the dev server running and a test user switched to "Umowa o pracę", open `/profile`, add a bonus named "Test" with amount 150, confirm it appears in the list, reload the page (confirm it persists), then delete it and confirm it disappears.

- [ ] **Step 9: Run client test suite and typecheck**

Run: `cd client && npx tsc --noEmit && npx vitest run`
Expected: no errors, no regressions.

- [ ] **Step 10: Commit**

```bash
git add client/features/profile-form client/messages
git commit -m "feat(profile): add removable custom monthly bonuses"
```

---

### Task 16: `MonthTable`/`totals-row` — conditional overtime columns

**Files:**
- Modify: `client/widgets/month-table/ui/MonthTable.tsx`
- Modify: `client/widgets/month-table/ui/totals-row.tsx`
- Modify: `client/messages/{uk,en,pl,ro}.json`

**Interfaces:**
- Consumes: `DailyEntryRow.overtimeDayHours`/`overtimeNightHours` (Task 11), `UserSettings.employmentType` (Task 1).

- [ ] **Step 1: Add translation keys to all four locale files**

Add to the `dashboard` section:

uk: `"tableOvertimeDay": "Надгод. день", "tableOvertimeNight": "Надгод. ніч",`
en: `"tableOvertimeDay": "OT day", "tableOvertimeNight": "OT night",`
pl: `"tableOvertimeDay": "Nadg. dzień", "tableOvertimeNight": "Nadg. noc",`
ro: `"tableOvertimeDay": "Supl. zi", "tableOvertimeNight": "Supl. noapte",`

- [ ] **Step 2: Add the conditional columns to `MonthTable.tsx`**

In `client/widgets/month-table/ui/MonthTable.tsx`, replace the `nightBonusEnabled`/`housingBonusEnabled` header-conditions block (current lines 59–64) with:

```tsx
            {(settings.employmentType === 'umowa_o_prace' || settings.nightBonusEnabled) && (
              <TableHead>{t('tableNightHours')}</TableHead>
            )}
            {settings.employmentType !== 'umowa_o_prace' && settings.housingBonusEnabled && (
              <TableHead>{t('tableHousing')}</TableHead>
            )}
            {settings.employmentType === 'umowa_o_prace' && (
              <>
                <TableHead>{t('tableOvertimeDay')}</TableHead>
                <TableHead>{t('tableOvertimeNight')}</TableHead>
              </>
            )}
```

And replace the matching row-cell block (current lines 98–105) with:

```tsx
              {(settings.employmentType === 'umowa_o_prace' || settings.nightBonusEnabled) && (
                <TableCell>
                  {formatHours(day.nightHours)} ({formatAmount(day.result.nightBonus)})
                </TableCell>
              )}
              {settings.employmentType !== 'umowa_o_prace' && settings.housingBonusEnabled && (
                <TableCell>{formatAmount(day.result.housingBonus)}</TableCell>
              )}
              {settings.employmentType === 'umowa_o_prace' && (
                <>
                  <TableCell>{formatHours(day.overtimeDayHours)}</TableCell>
                  <TableCell>{formatHours(day.overtimeNightHours)}</TableCell>
                </>
              )}
```

- [ ] **Step 3: Apply the matching change to `totals-row.tsx`**

In `client/widgets/month-table/ui/totals-row.tsx`, add `import type { MonthlySummary } from '@/entities/entry';` is already present — extend `Props`'s consumer usage isn't needed (settings already passed in). Replace the current `nightBonusEnabled`/`housingBonusEnabled` block (lines 37–44) with:

```tsx
      {(settings.employmentType === 'umowa_o_prace' || settings.nightBonusEnabled) && (
        <TableCell>
          {formatHours(monthly.totalNightHours)} ({formatAmount(monthly.nightBonus)})
        </TableCell>
      )}
      {settings.employmentType !== 'umowa_o_prace' && settings.housingBonusEnabled && (
        <TableCell>{formatAmount(monthly.housingBonus)}</TableCell>
      )}
      {settings.employmentType === 'umowa_o_prace' && (
        <>
          <TableCell>{formatHours(monthly.totalOvertimeDayHours)}</TableCell>
          <TableCell>{formatHours(monthly.totalOvertimeNightHours)}</TableCell>
        </>
      )}
```

- [ ] **Step 4: Manual verification**

With a test user on "Umowa o pracę" who has at least one entry with more than 8 hours worked, open `/dashboard` and confirm the table shows "Надгод. день"/"Надгод. ніч" columns with correct hour values, and that the totals row sums them correctly.

- [ ] **Step 5: Run client test suite and typecheck**

Run: `cd client && npx tsc --noEmit && npx vitest run`
Expected: no errors, no regressions.

- [ ] **Step 6: Commit**

```bash
git add client/widgets/month-table client/messages
git commit -m "feat(month-table): show overtime day/night columns for umowa o pracę"
```

---

### Task 17: Final integration verification

**Files:** none (verification only)

- [ ] **Step 1: Full server test suite**

Run: `cd server && npx jest`
Expected: all suites pass, including `shift-time.util.spec.ts`, `calculation.service.spec.ts`, `contract-settings.service.spec.ts`, and every pre-existing spec.

- [ ] **Step 2: Full server typecheck and build**

Run: `cd server && npx tsc --noEmit && npm run build`
Expected: no errors, `dist/` produced.

- [ ] **Step 3: Full client test suite**

Run: `cd client && npx vitest run`
Expected: all suites pass, including the new `ThresholdsFieldArray.test.tsx` and `useCustomBonuses.test.ts`.

- [ ] **Step 4: Full client typecheck, lint, and build**

Run: `cd client && npx tsc --noEmit && npm run lint && npm run build`
Expected: no errors. (Do not run `npm run build` while a `npm run dev` server is live in the same `client/` directory — it corrupts the `.next` cache; stop `dev` first if it's running.)

- [ ] **Step 5: End-to-end manual walkthrough**

With `server` and `client` dev servers running: register a brand-new account, choose "Umowa o pracę" at onboarding, complete all steps, add two daily entries (one under 8h, one over 8h with a portion after 22:00), open `/dashboard` and confirm the table/threshold widget/buffer widget render without errors and show sane numbers, open `/profile`, add and remove a custom bonus, switch employment type back to "Zlecenie" and confirm the original UI still renders correctly with no leftover contract-only columns.

- [ ] **Step 6: Commit (only if Steps 1-5 required fixes)**

```bash
git add -A
git commit -m "fix: address integration issues found during final verification"
```

(Skip this commit if no fixes were needed.)
