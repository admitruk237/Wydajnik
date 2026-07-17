# Umowa o pracę Payroll Formulas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the flat, user-entered night/overtime rates on the "umowa o pracę" pay model with formulas derived from a user-entered monthly salary and minimum wage, a hardcoded monthly working-hours-norm table, and add an approximate gross-to-net salary estimate.

**Architecture:** Two new pure calculation modules (`working-hours-norm.ts`, `net-salary.util.ts`) live alongside `CalculationService`. `ContractSettings` swaps its four flat rate fields for `monthlySalary`/`minimumWage`/`isUnder26`/`ppkEnabled`. `CalculationService.calculateDailyContract`/`calculateMonthlyContract` derive an hourly rate from `monthlySalary ÷ workingHoursNorm` and compute night/overtime pay from that plus the minimum-wage-based night differential; base salary is month-only (never allocated per day). `EntriesService` resolves the month's hours norm, computes the approximate net salary once per month from the gross total, and attaches it to the monthly response. PR #7 (this same branch) is unmerged, so this plan edits the existing entity/migration/UI directly rather than layering a new migration on top.

**Tech Stack:** NestJS + TypeORM + Postgres (server), Next.js App Router + FSD + Zustand + TanStack Query + react-hook-form + zod (client), Jest (server tests), Vitest + Testing Library (client tests).

## Global Constraints

- Minimum wage and working-hours-norm are **hardcoded per year** (not computed from a holiday calendar) — official Polish figures, source cited in the spec (§2), updated manually once a year.
- 2026 working-hours norm (hours/month): Jan 160, Feb 160, Mar 176, Apr 168, May 160, Jun 168, Jul 184, Aug 160, Sep 176, Oct 176, Nov 160, Dec 160 (sum 2008).
- `monthlySalary` and `minimumWage` are user-entered fields (not hardcoded) — the user updates `minimumWage` themselves when it changes.
- Overtime pay is the FULL replacement pay for those hours (`hourlyRate × 1.5` day, `× 2.0` night) — never just a "+50%/+100% surcharge on top of an assumed base," since the monthly oklad does not cover overtime hours at all.
- Night differential (`dodatek nocny`) applies to ALL night hours (including ones that are also overtime) as an independent additive surcharge: `nightHours × (0.20 × minimumWage ÷ workingHoursNorm)`.
- Base salary (`monthlySalary`) is a MONTH-only concept — `calculateDailyContract` always returns `basePay: 0`; it is never allocated across days.
- Net salary is an **approximation** — ZUS 13.71%, PPK 2% (if enabled), health insurance 9% (on gross − ZUS, not tax-deductible), PIT 12% on (gross − ZUS − 250 zł) minus 300 zł monthly tax-reducing amount, or PIT = 0 entirely if `isUnder26`. Round only the final `netTotal`, not intermediate sums.
- NEVER `any`/`as any` beyond the existing, already-`eslint-disable`d zod-resolver casts already present in the touched files. Regular `function` declarations only for client components/hooks. `interface` for props/DTOs.
- All new UI copy in all four locale files (`uk`, `en`, `pl`, `ro`) — never leave a locale with a missing key. Remove i18n keys that become unused as part of the same task that removes their last usage.
- Commit after every task, Conventional Commits style (`feat(scope): ...`/`fix(scope): ...`), per `.claude/rules/git.md`.

---

## File Map

**Server — new:**
- `server/src/calculation/working-hours-norm.ts`
- `server/src/calculation/working-hours-norm.spec.ts`
- `server/src/calculation/net-salary.util.ts`
- `server/src/calculation/net-salary.util.spec.ts`

**Server — modified:**
- `server/src/contract-settings/entities/contract-settings.entity.ts`
- `server/src/contract-settings/default-contract-settings.ts`
- `server/src/contract-settings/dto/update-contract-settings.dto.ts`
- `server/src/contract-settings/contract-settings.service.spec.ts`
- `server/src/calculation/calculation.types.ts`
- `server/src/calculation/calculation.service.ts`
- `server/src/calculation/calculation.service.spec.ts`
- `server/src/entries/entries.service.ts`
- `server/src/entries/entries.service.spec.ts`
- `server/src/db/migrations/` (old `AddContractSettings` migration replaced with a freshly generated one)

**Client — modified:**
- `client/entities/contract-settings/model/types.ts`
- `client/entities/entry/model/types.ts`
- `client/features/onboarding/ui/OnboardingWizard.tsx`
- `client/features/profile-form/ui/ProfileForm.tsx`
- `client/widgets/threshold-widget/ui/ThresholdWidget.tsx`
- `client/messages/{uk,en,pl,ro}.json`

---

### Task 1: `working-hours-norm.ts` — monthly hours lookup (TDD)

**Files:**
- Create: `server/src/calculation/working-hours-norm.ts`
- Create: `server/src/calculation/working-hours-norm.spec.ts`

**Interfaces:**
- Produces: `getWorkingHoursNorm(year: number, month: number): number`.

- [ ] **Step 1: Write the failing tests**

`server/src/calculation/working-hours-norm.spec.ts`:
```ts
import { getWorkingHoursNorm } from './working-hours-norm';

describe('getWorkingHoursNorm', () => {
  it('returns the official 2026 norm for each month', () => {
    expect(getWorkingHoursNorm(2026, 1)).toBe(160);
    expect(getWorkingHoursNorm(2026, 2)).toBe(160);
    expect(getWorkingHoursNorm(2026, 3)).toBe(176);
    expect(getWorkingHoursNorm(2026, 4)).toBe(168);
    expect(getWorkingHoursNorm(2026, 5)).toBe(160);
    expect(getWorkingHoursNorm(2026, 6)).toBe(168);
    expect(getWorkingHoursNorm(2026, 7)).toBe(184);
    expect(getWorkingHoursNorm(2026, 8)).toBe(160);
    expect(getWorkingHoursNorm(2026, 9)).toBe(176);
    expect(getWorkingHoursNorm(2026, 10)).toBe(176);
    expect(getWorkingHoursNorm(2026, 11)).toBe(160);
    expect(getWorkingHoursNorm(2026, 12)).toBe(160);
  });

  it('sums to the official annual total of 2008 hours', () => {
    const total = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].reduce(
      (sum, month) => sum + getWorkingHoursNorm(2026, month),
      0,
    );
    expect(total).toBe(2008);
  });

  it('falls back to the average annual hours for a year not in the table', () => {
    expect(getWorkingHoursNorm(2027, 1)).toBeCloseTo(167.33, 1);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd server && npx jest working-hours-norm.spec.ts`
Expected: FAIL — `./working-hours-norm` module does not exist yet.

- [ ] **Step 3: Implement**

`server/src/calculation/working-hours-norm.ts`:
```ts
// Official Polish monthly working-hours norm ("wymiar czasu pracy"), per
// Art. 130 Kodeksu pracy — published in advance each year, not computed
// from a holiday calendar. Update this table once a year when the new
// official figures are published (e.g. via kalendarzswiat.pl or GIP).
const WORKING_HOURS_NORM: Record<number, Record<number, number>> = {
  2026: {
    1: 160,
    2: 160,
    3: 176,
    4: 168,
    5: 160,
    6: 168,
    7: 184,
    8: 160,
    9: 176,
    10: 176,
    11: 160,
    12: 160,
  },
};

const AVERAGE_ANNUAL_HOURS_FALLBACK = 2008 / 12;

export function getWorkingHoursNorm(year: number, month: number): number {
  return WORKING_HOURS_NORM[year]?.[month] ?? AVERAGE_ANNUAL_HOURS_FALLBACK;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd server && npx jest working-hours-norm.spec.ts`
Expected: PASS — 3/3 tests green.

- [ ] **Step 5: Commit**

```bash
git add server/src/calculation/working-hours-norm.ts server/src/calculation/working-hours-norm.spec.ts
git commit -m "feat(calculation): add hardcoded monthly working-hours norm lookup"
```

---

### Task 2: `net-salary.util.ts` — approximate gross-to-net (TDD)

**Files:**
- Create: `server/src/calculation/net-salary.util.ts`
- Create: `server/src/calculation/net-salary.util.spec.ts`

**Interfaces:**
- Produces: `NetSalaryOptions { isUnder26: boolean; ppkEnabled: boolean }`, `calculateNetSalary(gross: number, options: NetSalaryOptions): number`.

- [ ] **Step 1: Write the failing tests**

`server/src/calculation/net-salary.util.spec.ts`:
```ts
import { calculateNetSalary } from './net-salary.util';

describe('calculateNetSalary', () => {
  it('applies ZUS, health insurance, and PIT for a standard employee', () => {
    // gross 6500: zus=891.15, healthBase=5608.85, health=504.7965,
    // pitBase=5358.85, pit=max(0,5358.85*0.12-300)=343.062
    // net = 6500 - 891.15 - 504.7965 - 343.062 = 4760.99 (rounded)
    const net = calculateNetSalary(6500, { isUnder26: false, ppkEnabled: false });
    expect(net).toBeCloseTo(4760.99, 1);
  });

  it('pays zero PIT when isUnder26 is true', () => {
    // gross 6500: zus=891.15, healthBase=5608.85, health=504.7965, pit=0
    // net = 6500 - 891.15 - 504.7965 = 5104.05
    const net = calculateNetSalary(6500, { isUnder26: true, ppkEnabled: false });
    expect(net).toBeCloseTo(5104.05, 1);
  });

  it('deducts an additional 2% when ppkEnabled is true', () => {
    const withoutPpk = calculateNetSalary(6500, { isUnder26: false, ppkEnabled: false });
    const withPpk = calculateNetSalary(6500, { isUnder26: false, ppkEnabled: true });
    expect(withoutPpk - withPpk).toBeCloseTo(6500 * 0.02, 2);
  });

  it('never returns negative PIT for a low gross salary', () => {
    // gross 1000: pitBase = 1000 - 137.1 - 250 = 612.9; 612.9*0.12=73.548 < 300
    // -> pit clamped to 0, not negative
    const net = calculateNetSalary(1000, { isUnder26: false, ppkEnabled: false });
    const zus = 1000 * 0.1371;
    const health = (1000 - zus) * 0.09;
    expect(net).toBeCloseTo(1000 - zus - health, 2); // no PIT subtracted
  });

  it('returns 0 for 0 gross', () => {
    expect(calculateNetSalary(0, { isUnder26: false, ppkEnabled: false })).toBe(0);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd server && npx jest net-salary.util.spec.ts`
Expected: FAIL — `./net-salary.util` module does not exist yet.

- [ ] **Step 3: Implement**

`server/src/calculation/net-salary.util.ts`:
```ts
// Approximate gross-to-net calculator for a standard umowa o pracę employee
// in Poland. Deliberately simplified — see docs/superpowers/specs/2026-07-16-
// umowa-o-prace-payroll-formulas-design.md §6 for the accepted simplifications
// (no annual "ulga dla młodych" limit tracking, no joint taxation, standard
// KUP/PPK rate only). This is an orientation figure, not a payroll system.
const ZUS_RATE = 0.1371;
const PPK_RATE = 0.02;
const HEALTH_INSURANCE_RATE = 0.09;
const MONTHLY_TAX_DEDUCTIBLE_COST = 250; // koszty uzyskania przychodu
const PIT_RATE = 0.12;
const MONTHLY_TAX_REDUCING_AMOUNT = 300; // kwota zmniejszająca podatek (PIT-2 filed)

export interface NetSalaryOptions {
  isUnder26: boolean;
  ppkEnabled: boolean;
}

export function calculateNetSalary(
  gross: number,
  options: NetSalaryOptions,
): number {
  const zus = gross * ZUS_RATE;
  const ppk = options.ppkEnabled ? gross * PPK_RATE : 0;
  const healthInsurance = (gross - zus) * HEALTH_INSURANCE_RATE;
  const pitBase = gross - zus - MONTHLY_TAX_DEDUCTIBLE_COST;
  const pit = options.isUnder26
    ? 0
    : Math.max(0, pitBase * PIT_RATE - MONTHLY_TAX_REDUCING_AMOUNT);
  const net = gross - zus - ppk - healthInsurance - pit;
  return Math.round((net + Number.EPSILON) * 100) / 100;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd server && npx jest net-salary.util.spec.ts`
Expected: PASS — 5/5 tests green.

- [ ] **Step 5: Commit**

```bash
git add server/src/calculation/net-salary.util.ts server/src/calculation/net-salary.util.spec.ts
git commit -m "feat(calculation): add approximate gross-to-net salary calculator"
```

---

### Task 3: Replace `ContractSettings` fields + defaults

**Files:**
- Modify: `server/src/contract-settings/entities/contract-settings.entity.ts`
- Modify: `server/src/contract-settings/default-contract-settings.ts`

**Interfaces:**
- Produces: `ContractSettings { ..., monthlySalary: number, minimumWage: number, isUnder26: boolean, ppkEnabled: boolean, akordThresholds, customBonuses }` (grossRate/nightBonusRate/overtimeDayRate/overtimeNightRate removed).

- [ ] **Step 1: Replace the entity's rate columns**

In `server/src/contract-settings/entities/contract-settings.entity.ts`, replace the four `@Column` blocks for `grossRate`/`nightBonusRate`/`overtimeDayRate`/`overtimeNightRate` (lines 23-33) with:

```ts
  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  monthlySalary: number;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer })
  minimumWage: number;

  @Column({ default: false })
  isUnder26: boolean;

  @Column({ default: false })
  ppkEnabled: boolean;
```

- [ ] **Step 2: Update the default builder**

Replace `server/src/contract-settings/default-contract-settings.ts` in full:

```ts
import { ContractSettings } from './entities/contract-settings.entity';
import { AkordThreshold } from './entities/akord-threshold.entity';

// 4806 zł is the official 2026 Polish minimum monthly wage (Rozporządzenie
// Rady Ministrów z 11.09.2025, Dz.U. 2025 poz. 1242) — seeded as a helpful
// starting default; the user can (and eventually must) update it themselves
// when the law changes.
const DEFAULT_MINIMUM_WAGE_2026 = 4806;

export function buildDefaultContractSettings(): ContractSettings {
  const settings = new ContractSettings();
  settings.monthlySalary = 0;
  settings.minimumWage = DEFAULT_MINIMUM_WAGE_2026;
  settings.isUnder26 = false;
  settings.ppkEnabled = false;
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

- [ ] **Step 3: Verify server typecheck**

Run: `cd server && npx tsc --noEmit`
Expected: errors will surface in every file still referencing the removed field names (`contract-settings.service.spec.ts`, `dto/update-contract-settings.dto.ts`, `calculation.types.ts`, `calculation.service.ts`, `calculation.service.spec.ts`, `entries.service.ts`) — this is expected at this point in the plan; they're fixed in Tasks 4, 5, 7, 8, 9. Do not fix them in this task.

- [ ] **Step 4: Commit**

```bash
git add server/src/contract-settings/entities/contract-settings.entity.ts server/src/contract-settings/default-contract-settings.ts
git commit -m "feat(contract-settings): replace flat rate fields with monthlySalary/minimumWage/isUnder26/ppkEnabled"
```

---

### Task 4: Replace DTO fields

**Files:**
- Modify: `server/src/contract-settings/dto/update-contract-settings.dto.ts`

**Interfaces:**
- Produces: `UpdateContractSettingsDto { monthlySalary?, minimumWage?, isUnder26?, ppkEnabled?, akordThresholds? }`.

- [ ] **Step 1: Replace the four rate fields**

In `server/src/contract-settings/dto/update-contract-settings.dto.ts`, replace the `grossRate`/`nightBonusRate`/`overtimeDayRate`/`overtimeNightRate` optional fields (lines 29-47) with:

```ts
  @IsOptional()
  @IsNumber()
  @Min(0)
  monthlySalary?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  minimumWage?: number;

  @IsOptional()
  @IsBoolean()
  isUnder26?: boolean;

  @IsOptional()
  @IsBoolean()
  ppkEnabled?: boolean;
```

Add `IsBoolean` to the `class-validator` import list at the top of the file (alongside the existing `IsArray, IsNumber, IsOptional, Min, ValidateNested`).

- [ ] **Step 2: Verify server typecheck**

Run: `cd server && npx tsc --noEmit`
Expected: same set of pending errors as Task 3 minus the DTO file, which should now be clean.

- [ ] **Step 3: Commit**

```bash
git add server/src/contract-settings/dto/update-contract-settings.dto.ts
git commit -m "feat(contract-settings): replace DTO rate fields with monthlySalary/minimumWage/isUnder26/ppkEnabled"
```

---

### Task 5: Fix `ContractSettingsService` tests for the new fields

**Files:**
- Modify: `server/src/contract-settings/contract-settings.service.spec.ts`

**Interfaces:**
- Consumes: `ContractSettings`/`buildDefaultContractSettings` (Task 3).

`ContractSettingsService.update()` itself (`server/src/contract-settings/contract-settings.service.ts`) does NOT need any code change — its per-field `if (dto.X !== undefined) settings.X = dto.X` pattern is field-name-agnostic in shape, but the actual field names it references (`grossRate` etc., lines 42-48) must be updated to match Task 3/4's new fields.

- [ ] **Step 1: Update the service's `update()` field assignments**

In `server/src/contract-settings/contract-settings.service.ts`, replace lines 42-48 (the four `if (dto.X !== undefined) settings.X = dto.X;` blocks) with:

```ts
    if (dto.monthlySalary !== undefined)
      settings.monthlySalary = dto.monthlySalary;
    if (dto.minimumWage !== undefined) settings.minimumWage = dto.minimumWage;
    if (dto.isUnder26 !== undefined) settings.isUnder26 = dto.isUnder26;
    if (dto.ppkEnabled !== undefined) settings.ppkEnabled = dto.ppkEnabled;
```

- [ ] **Step 2: Update the two tests that reference old field names**

In `server/src/contract-settings/contract-settings.service.spec.ts`:

Replace the "creates and returns default contract settings" test's assertions (lines 40-43) with:
```ts
    expect(result.monthlySalary).toBe(0);
    expect(result.minimumWage).toBe(4806);
    expect(result.isUnder26).toBe(false);
    expect(result.ppkEnabled).toBe(false);
```

Replace the "only updates fields present in the DTO" test (lines 51-64) with:
```ts
  it('only updates fields present in the DTO', async () => {
    const existing = { id: 's1', monthlySalary: 5000, minimumWage: 4806 };
    const save = jest.fn().mockImplementation((s) => s);
    const { service } = buildService({
      findOne: jest.fn().mockResolvedValue(existing),
      save,
    });

    await service.update('u1', { monthlySalary: 5500 });

    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ monthlySalary: 5500, minimumWage: 4806 }),
    );
  });
```

- [ ] **Step 3: Run the tests**

Run: `cd server && npx jest contract-settings.service.spec.ts`
Expected: PASS — 4/4 tests green.

- [ ] **Step 4: Verify server typecheck**

Run: `cd server && npx tsc --noEmit`
Expected: errors remain only in `calculation.types.ts`, `calculation.service.ts`, `calculation.service.spec.ts`, `entries.service.ts` (fixed in Tasks 7-9).

- [ ] **Step 5: Commit**

```bash
git add server/src/contract-settings/contract-settings.service.ts server/src/contract-settings/contract-settings.service.spec.ts
git commit -m "fix(contract-settings): update service and tests for renamed fields"
```

---

### Task 6: Regenerate the migration

**Files:** none tracked individually (generated file)

- [ ] **Step 1: Ensure the dev Postgres is reachable**

Run: `cd server && npm run migration:show`
Expected: connects without error and lists the applied migrations (`InitialSchema...`, `DropFacebookAuth...`, `AddContractSettings...`). If the local Postgres container isn't running, start it first (`docker compose up -d db`, matching the port your `server/.env`'s `DB_PORT` expects).

- [ ] **Step 2: Revert the old `AddContractSettings` migration**

Run: `cd server && npm run migration:revert`
Expected: exits 0; `contract_settings`, `akord_thresholds`, `custom_bonuses` tables and the `user_settings.employmentType`/`daily_entries.overtimeDayHours`/`daily_entries.overtimeNightHours` columns are dropped (this is the entire `AddContractSettings` migration's `up()`, being undone).

- [ ] **Step 3: Delete the old migration file**

Find and delete the file matching `server/src/db/migrations/*-AddContractSettings.ts` (do not hand-edit it — it's being fully replaced since the schema it describes no longer matches the entities).

- [ ] **Step 4: Regenerate the migration**

Run: `cd server && npm run migration:generate -- src/db/migrations/AddContractSettings`
Expected: a new file `server/src/db/migrations/<new-timestamp>-AddContractSettings.ts` is created, containing the same shape as before (new tables, `employmentType`/overtime columns) but with `monthlySalary`, `minimumWage`, `isUnder26`, `ppkEnabled` columns on `contract_settings` instead of the four old rate columns.

- [ ] **Step 5: Read the generated file and confirm it matches expectations**

Read the generated migration. Confirm it contains exactly: `CREATE TABLE "contract_settings"` (with `monthlySalary`, `minimumWage`, `isUnder26`, `ppkEnabled` columns), `CREATE TABLE "akord_thresholds"`, `CREATE TABLE "custom_bonuses"`, `ALTER TABLE "user_settings" ADD "employmentType"`, `ALTER TABLE "daily_entries" ADD "overtimeDayHours"`/`"overtimeNightHours"`, and the matching FKs — no unrelated drift.

- [ ] **Step 6: Run the migration**

Run: `cd server && npm run migration:run`
Expected: exits 0, applies cleanly.

- [ ] **Step 7: Commit**

```bash
git add server/src/db/migrations/
git commit -m "chore(db): regenerate migration for monthlySalary/minimumWage/isUnder26/ppkEnabled"
```

---

### Task 7: Update calculation types

**Files:**
- Modify: `server/src/calculation/calculation.types.ts`

**Interfaces:**
- Produces: `ContractCalcSettings { monthlySalary, minimumWage, workingHoursNorm, akordThresholds }` (no `isUnder26`/`ppkEnabled` — those flow directly from the raw entity into the net-salary step, not through this type). `MonthlySummary` gains `netTotal: number | null`.

- [ ] **Step 1: Replace `ContractCalcSettings`**

In `server/src/calculation/calculation.types.ts`, replace the `ContractCalcSettings` interface (lines 65-71) with:

```ts
export interface ContractCalcSettings {
  monthlySalary: number;
  minimumWage: number;
  workingHoursNorm: number;
  akordThresholds: ThresholdDef[];
}
```

- [ ] **Step 2: Add `netTotal` to `MonthlySummary`**

Add `netTotal: number | null;` to the `MonthlySummary` interface, right after `total` (last field).

- [ ] **Step 3: Verify server typecheck**

Run: `cd server && npx tsc --noEmit`
Expected: new errors surface in `calculation.service.ts`/`.spec.ts` (missing `netTotal` in the 4 `MonthlySummary` object literals, and references to the removed `ContractCalcSettings` fields) and `entries.service.ts` — fixed in Tasks 8-9.

- [ ] **Step 4: Commit**

```bash
git add server/src/calculation/calculation.types.ts
git commit -m "feat(calculation): replace ContractCalcSettings rate fields, add MonthlySummary.netTotal"
```

---

### Task 8: Rewrite `calculateDailyContract`/`calculateMonthlyContract` formulas (TDD)

**Files:**
- Modify: `server/src/calculation/calculation.service.ts`
- Modify: `server/src/calculation/calculation.service.spec.ts`

**Interfaces:**
- Consumes: `ContractCalcSettings` (Task 7), `getWorkingHoursNorm` is NOT used here — `workingHoursNorm` arrives pre-resolved as a plain number field on `ContractCalcSettings` (resolved by `EntriesService` in Task 9); this method stays calendar-agnostic.
- Produces: same method names/signatures as before; `basePay` is always `0` in `calculateDailyContract`; `MonthlySummary.netTotal` is always `null` here (populated by `EntriesService`, not this service).

- [ ] **Step 1: Add `netTotal: null` to the 2 pre-existing `calculateMonthly` (zlecenie) object literals**

In `server/src/calculation/calculation.service.ts`, add `netTotal: null,` to the 2 `MonthlySummary`-returning object literals inside `calculateMonthly` (its early-return and final-return branches — `calculateDaily` returns `DailyResult`, not `MonthlySummary`, so it is untouched by this step). Concretely, add `netTotal: null,` right after `total: this.round(nightBonus + housingBonus),` (line ~115) and right after `total: this.round(basePay + nightBonus + housingBonus),` (line ~141).

This is also why `MonthTable.tsx`/`totals-row.tsx` need NO changes in this plan: they already read `day.result.total`/`monthly.total` generically, and once `calculateDailyContract` always returns `basePay: 0` (Step 5 below), those totals automatically stop including a per-day base-salary portion — matching design spec §8's "щоденний рядок показує лише нічна+надгодини+акорд" without touching the table widget at all.

- [ ] **Step 2: Verify this structural fix compiles**

Run: `cd server && npx tsc --noEmit`
Expected: the `calculateMonthly`-related errors from Task 7 are gone; remaining errors are all in `calculateDailyContract`/`calculateMonthlyContract` and their spec (fixed in the next steps of this task) plus `entries.service.ts` (Task 9).

- [ ] **Step 3: Write the failing tests for the new contract formulas**

Replace the entire `describe('CalculationService — contract (umowa o pracę)', ...)` block (lines 161-265) in `server/src/calculation/calculation.service.spec.ts` with:

```ts
describe('CalculationService — contract (umowa o pracę)', () => {
  const service = new CalculationService();

  // monthlySalary 5000, workingHoursNorm 168 -> hourlyRate = 29.7619...
  // minimumWage 4806, workingHoursNorm 168 -> nightRate = 0.20*4806/168 = 5.721428...
  // These match the real 2026 Polish figures used to validate the formulas by hand.
  const baseSettings: ContractCalcSettings = {
    monthlySalary: 5000,
    minimumWage: 4806,
    workingHoursNorm: 168,
    akordThresholds: [
      { level: 1, minValue: 0, maxValue: 99.99, rate: 0 },
      { level: 2, minValue: 100, maxValue: 149.99, rate: 0.05 },
      { level: 3, minValue: 150, maxValue: 999999, rate: 0.06 },
    ],
  };

  describe('calculateDailyContract', () => {
    it('never allocates base salary to a single day', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 8,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
      };
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.basePay).toBe(0);
    });

    it('pays the night differential from minimumWage/workingHoursNorm, not monthlySalary', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 8,
        nightHours: 2,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
      };
      // 0.20 * 4806 / 168 = 5.721428... ; * 2 nightHours = 11.442857 -> 11.44
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.nightBonus).toBeCloseTo(11.44, 2);
    });

    it('pays overtime as full hourlyRate x1.5 (day) / x2.0 (night), not a surcharge on top', () => {
      const input: ContractDailyInput = {
        totalValue: 0,
        hoursWorked: 10,
        nightHours: 0,
        overtimeDayHours: 1,
        overtimeNightHours: 1,
      };
      // hourlyRate = 5000/168 = 29.761904...
      // overtimeBonus = 29.761904*1.5 + 29.761904*2.0 = 44.642857 + 59.523809 = 104.166666
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.overtimeBonus).toBeCloseTo(104.17, 2);
    });

    it('still computes the akord bonus as rate * totalValue via the existing threshold mechanism', () => {
      const input: ContractDailyInput = {
        totalValue: 1300,
        hoursWorked: 8,
        nightHours: 0,
        overtimeDayHours: 0,
        overtimeNightHours: 0,
      };
      // productivity = 162.5 -> level 3, rate 0.06 -> 0.06*1300 = 78
      const result = service.calculateDailyContract(input, baseSettings);
      expect(result.threshold?.level).toBe(3);
      expect(result.akordBonus).toBe(78);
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
    it('pays monthlySalary once (not per entry) plus summed night/overtime/akord/custom bonuses', () => {
      const entries: ContractDailyInput[] = [
        { totalValue: 0, hoursWorked: 8, nightHours: 0, overtimeDayHours: 0, overtimeNightHours: 0 },
        { totalValue: 0, hoursWorked: 8, nightHours: 2, overtimeDayHours: 1, overtimeNightHours: 0 },
      ];
      const result = service.calculateMonthlyContract(entries, baseSettings, 300);

      expect(result.totalHours).toBe(16);
      expect(result.basePay).toBe(5000); // monthlySalary, once — not 5000 * some hours factor
      // nightBonus = 0.20*4806/168 * 2 = 11.442857 -> 11.44
      expect(result.nightBonus).toBeCloseTo(11.44, 2);
      // overtimeBonus = (5000/168)*1.5*1 = 44.642857 -> 44.64
      expect(result.overtimeBonus).toBeCloseTo(44.64, 2);
      expect(result.customBonusesTotal).toBe(300);
      expect(result.netTotal).toBeNull(); // populated by EntriesService, not here
      expect(result.total).toBeCloseTo(5000 + 11.44 + 44.64 + 300, 1);
    });

    it('pays no base salary for a month with zero logged hours', () => {
      const result = service.calculateMonthlyContract([], baseSettings, 0);
      expect(result.basePay).toBe(0);
      expect(result.total).toBe(0);
    });
  });
});
```

Also update the top-of-file import list to remove any now-unused symbols and confirm `ContractCalcSettings`/`ContractDailyInput` are still imported from `./calculation.types`.

- [ ] **Step 4: Run tests to verify they fail**

Run: `cd server && npx jest calculation.service.spec.ts`
Expected: FAIL — the contract describe block's tests fail because `calculateDailyContract`/`calculateMonthlyContract` still use the old formula (referencing `settings.grossRate` etc., which no longer exist on `ContractCalcSettings` — this should actually be a TypeScript compile error at this point, which is the expected "red" for this step).

- [ ] **Step 5: Implement the new formulas**

Replace `calculateDailyContract` (current lines 200-240) in `server/src/calculation/calculation.service.ts` with:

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

    const hourlyRate = settings.monthlySalary / settings.workingHoursNorm;
    const nightRate = (0.2 * settings.minimumWage) / settings.workingHoursNorm;

    // Base salary is a monthly concept — never allocated to a single day.
    const basePay = 0;
    const nightBonus = nightRate * nightHours;
    const overtimeBonus =
      hourlyRate * 1.5 * overtimeDayHours + hourlyRate * 2.0 * overtimeNightHours;

    const productivity = totalValue / hoursWorked;
    const threshold = this.findThreshold(productivity, settings.akordThresholds);
    const akordBonus = this.thresholdRate(threshold) * totalValue;

    return {
      productivity,
      threshold,
      basePay,
      nightBonus: this.round(nightBonus),
      housingBonus: 0,
      overtimeBonus: this.round(overtimeBonus),
      akordBonus: this.round(akordBonus),
      total: this.round(nightBonus + overtimeBonus + akordBonus),
    };
  }
```

Replace `calculateMonthlyContract` (current lines 242-300) with:

```ts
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

    const hourlyRate = settings.monthlySalary / settings.workingHoursNorm;
    const nightRate = (0.2 * settings.minimumWage) / settings.workingHoursNorm;

    const nightBonus = nightRate * totalNightHours;
    const overtimeBonus =
      hourlyRate * 1.5 * totalOvertimeDayHours + hourlyRate * 2.0 * totalOvertimeNightHours;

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
        netTotal: null,
        total: this.round(nightBonus + overtimeBonus + customBonusesTotal),
      };
    }

    const basePay = settings.monthlySalary;
    const productivity = totalValue / totalHours;
    const threshold = this.findThreshold(productivity, settings.akordThresholds);
    const akordBonus = this.thresholdRate(threshold) * totalValue;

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
      netTotal: null,
      total: this.round(
        basePay + nightBonus + overtimeBonus + akordBonus + customBonusesTotal,
      ),
    };
  }
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `cd server && npx jest calculation.service.spec.ts`
Expected: PASS — all tests green (zlecenie tests unchanged and still passing, contract tests rewritten and passing).

- [ ] **Step 7: Run the full server suite**

Run: `cd server && npx jest`
Expected: all suites pass except `entries.service.spec.ts` (fixed in Task 9) and possibly `contract-settings.service.spec.ts` if Task 5 wasn't completed first — confirm no NEW failures beyond those already expected.

- [ ] **Step 8: Commit**

```bash
git add server/src/calculation/calculation.service.ts server/src/calculation/calculation.service.spec.ts
git commit -m "feat(calculation): compute contract night/overtime pay from monthlySalary and minimumWage"
```

---

### Task 9: Wire `EntriesService` — working-hours norm + net salary

**Files:**
- Modify: `server/src/entries/entries.service.ts`
- Modify: `server/src/entries/entries.service.spec.ts`

**Interfaces:**
- Consumes: `getWorkingHoursNorm` (Task 1), `calculateNetSalary` (Task 2), `ContractCalcSettings` (Task 7), `calculateMonthlyContract` (Task 8).
- Produces: `EntriesService.getMonth`'s `monthly.netTotal` is populated (a number) for `umowa_o_prace` users, and explicitly `null` for `zlecenie` users.

- [ ] **Step 1: Update `toContractCalcSettings` and the contract branch of `getMonth`**

In `server/src/entries/entries.service.ts`:

Add imports:
```ts
import { getWorkingHoursNorm } from '../calculation/working-hours-norm';
import { calculateNetSalary } from '../calculation/net-salary.util';
```

Replace `toContractCalcSettings` (current lines 44-57) — it now needs the resolved `workingHoursNorm`, so change its signature to accept it as a second parameter:

```ts
  private toContractCalcSettings(
    s: ContractSettings,
    workingHoursNorm: number,
  ): ContractCalcSettings {
    return {
      monthlySalary: Number(s.monthlySalary),
      minimumWage: Number(s.minimumWage),
      workingHoursNorm,
      akordThresholds: (s.akordThresholds ?? []).map((t: any) => ({
        level: t.level,
        minValue: Number(t.minValue),
        maxValue: Number(t.maxValue),
        rate: Number(t.rate),
      })),
    };
  }
```

In `getMonth`, the contract branch (current lines 90-135) — replace the settings-resolution and `monthly:` construction with:

```ts
    if (userSettings.employmentType === 'umowa_o_prace') {
      const rawContractSettings = await this.contractSettings.getForUser(userId);
      const workingHoursNorm = getWorkingHoursNorm(year, mon);
      const contractSettings = this.toContractCalcSettings(
        rawContractSettings,
        workingHoursNorm,
      );
      const customBonusesTotal = (rawContractSettings.customBonuses ?? []).reduce(
        (sum, b) => sum + Number(b.amount),
        0,
      );
      const inputs = rows.map((r) => this.toContractInput(r));

      const monthly = this.calc.calculateMonthlyContract(
        inputs,
        contractSettings,
        customBonusesTotal,
      );
      const netTotal = calculateNetSalary(monthly.total, {
        isUnder26: rawContractSettings.isUnder26,
        ppkEnabled: rawContractSettings.ppkEnabled,
      });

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
        monthly: { ...monthly, netTotal },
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
```

Note: `year`/`mon` are already parsed at the top of `getMonth` (existing lines 78) — no new parsing needed, `getWorkingHoursNorm(year, mon)` uses them directly.

- [ ] **Step 2: Run tests to see the expected failure**

Run: `cd server && npx jest entries.service.spec.ts`
Expected: FAIL — the existing `umowa_o_prace` describe block's test (added in the original plan's Task 9 fix cycle) references `grossRate`/`nightBonusRate`/`overtimeDayRate`/`overtimeNightRate` in its mocked `ContractSettings` fixture, which no longer compiles/matches.

- [ ] **Step 3: Update the contract-path test fixture and assertions**

Read the current `describe('EntriesService.getMonth (umowa_o_prace)', ...)` block in `server/src/entries/entries.service.spec.ts` first (it mocks `contractSettingsService.getForUser` to return a `ContractSettings`-shaped object and asserts on `result.monthly`/`result.days[0].result`). Update its mocked `ContractSettings` fixture to:

```ts
    contractSettingsService.getForUser = jest.fn().mockResolvedValue({
      monthlySalary: 5000,
      minimumWage: 4806,
      isUnder26: false,
      ppkEnabled: false,
      akordThresholds: [
        { level: 1, minValue: 0, maxValue: 99.99, rate: 0 },
        { level: 2, minValue: 100, maxValue: 149.99, rate: 0.05 },
        { level: 3, minValue: 150, maxValue: 999999, rate: 0.06 },
      ],
      customBonuses: [{ amount: 100 }, { amount: 200 }],
    });
```

(Adjust the exact mock-setup syntax to match however the existing test wires `contractSettingsService` — it may be a Jest mock object passed to the constructor rather than a reassigned method; mirror the file's existing pattern exactly, just swap the field names.)

Update assertions that referenced the old formula's numbers (e.g. `result.days[0].result.basePay`/`.overtimeBonus`) to the new formula's expected values, computed by hand the same way Task 8's tests were (using the fixture's `monthlySalary`/`minimumWage` and whatever `hoursWorked`/`nightHours`/`overtimeDayHours`/`overtimeNightHours` the mocked `DailyEntry` rows already use in this test — read the current mocked rows first, then compute: `hourlyRate = monthlySalary/workingHoursNorm` using `getWorkingHoursNorm(<the test's year>, <the test's month>)` for whichever month the test's `getMonth(...)` call targets). Also add an assertion that `result.monthly.netTotal` is a number (not null) for this path, e.g. `expect(result.monthly.netTotal).not.toBeNull();` and `expect(typeof result.monthly.netTotal).toBe('number');`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd server && npx jest entries.service.spec.ts`
Expected: PASS.

- [ ] **Step 5: Run the full server suite**

Run: `cd server && npx tsc --noEmit && npx jest`
Expected: no errors, all suites pass.

- [ ] **Step 6: Commit**

```bash
git add server/src/entries/entries.service.ts server/src/entries/entries.service.spec.ts
git commit -m "feat(entries): resolve working-hours norm and compute net salary for umowa o pracę"
```

---

### Task 10: Client entity types — `ContractSettings` + `MonthlySummary.netTotal`

**Files:**
- Modify: `client/entities/contract-settings/model/types.ts`
- Modify: `client/entities/entry/model/types.ts`

**Interfaces:**
- Produces: `ContractSettings { monthlySalary, minimumWage, isUnder26, ppkEnabled, akordThresholds, customBonuses }`, `UpdateContractSettingsDto` mirrors it (all optional), `MonthlySummary.netTotal: number | null`.

- [ ] **Step 1: Replace the client `ContractSettings`/`UpdateContractSettingsDto` fields**

Replace `client/entities/contract-settings/model/types.ts` in full:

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
  monthlySalary: number;
  minimumWage: number;
  isUnder26: boolean;
  ppkEnabled: boolean;
  akordThresholds: AkordThreshold[];
  customBonuses: CustomBonus[];
}

export interface UpdateContractSettingsDto {
  monthlySalary?: number;
  minimumWage?: number;
  isUnder26?: boolean;
  ppkEnabled?: boolean;
  akordThresholds?: AkordThreshold[];
}

export interface CreateCustomBonusDto {
  name: string;
  amount: number;
}
```

- [ ] **Step 2: Add `netTotal` to the client `MonthlySummary`**

In `client/entities/entry/model/types.ts`, add `netTotal: number | null;` to the `MonthlySummary` interface, right after `total` (last field) — same position as the server type (Task 7).

- [ ] **Step 3: Verify client typecheck**

Run: `cd client && npx tsc --noEmit`
Expected: errors surface in `OnboardingWizard.tsx`/`ProfileForm.tsx` (references to the removed `grossRate` etc. fields) — fixed in Tasks 11-12. `ThresholdWidget.tsx`/`MonthTable.tsx`/`totals-row.tsx` should NOT error (they don't reference the removed fields; `netTotal` is additive).

- [ ] **Step 4: Commit**

```bash
git add client/entities/contract-settings/model/types.ts client/entities/entry/model/types.ts
git commit -m "feat(contract-settings): replace client rate fields, add MonthlySummary.netTotal"
```

---

### Task 11: Onboarding — replace rate/overtime steps with salary + personal-info steps

**Files:**
- Modify: `client/features/onboarding/ui/OnboardingWizard.tsx`
- Modify: `client/messages/{uk,en,pl,ro}.json`

**Interfaces:**
- Consumes: `ContractSettings`/`UpdateContractSettingsDto` (Task 10).
- Produces: onboarding step 2 collects `monthlySalary`+`minimumWage`; step 3 collects `isUnder26`+`ppkEnabled` (both optional booleans, no validation needed); step 4 (akord thresholds) unchanged; `TOTAL_STEPS` for `umowa_o_prace` stays `4`.

- [ ] **Step 1: Update translation keys in all four locale files**

In the `onboarding` section of each locale file, REMOVE these now-unused keys: `contractRateTitle`, `contractRateDescription`, `grossRateLabel`, `contractNightBonusRateLabel`, `contractOvertimeTitle`, `contractOvertimeDescription`, `overtimeDayRateLabel`, `overtimeNightRateLabel`. ADD these new keys:

uk.json:
```json
    "monthlySalaryTitle": "Оклад",
    "monthlySalaryDescription": "Вкажи свій оклад брутто на місяць та поточну мінімальну зарплату в Польщі.",
    "monthlySalaryLabel": "Оклад брутто на місяць (PLN)",
    "minimumWageLabel": "Мінімальна зарплата в Польщі зараз (PLN)",
    "personalInfoTitle": "Про тебе",
    "personalInfoDescription": "Це потрібно лише для орієнтовного розрахунку суми на руки.",
    "isUnder26Label": "Мені ще нема 26 років",
    "ppkEnabledLabel": "Я в PPK"
```
en.json:
```json
    "monthlySalaryTitle": "Salary",
    "monthlySalaryDescription": "Enter your gross monthly salary and the current Polish minimum wage.",
    "monthlySalaryLabel": "Gross monthly salary (PLN)",
    "minimumWageLabel": "Current Polish minimum wage (PLN)",
    "personalInfoTitle": "About you",
    "personalInfoDescription": "Only used for an approximate net-pay estimate.",
    "isUnder26Label": "I'm not yet 26 years old",
    "ppkEnabledLabel": "I'm enrolled in PPK"
```
pl.json:
```json
    "monthlySalaryTitle": "Wynagrodzenie",
    "monthlySalaryDescription": "Podaj swoje wynagrodzenie brutto miesięcznie oraz aktualną płacę minimalną w Polsce.",
    "monthlySalaryLabel": "Wynagrodzenie brutto miesięcznie (PLN)",
    "minimumWageLabel": "Aktualna płaca minimalna w Polsce (PLN)",
    "personalInfoTitle": "O Tobie",
    "personalInfoDescription": "Potrzebne tylko do orientacyjnego wyliczenia kwoty netto.",
    "isUnder26Label": "Nie mam jeszcze 26 lat",
    "ppkEnabledLabel": "Jestem uczestnikiem PPK"
```
ro.json:
```json
    "monthlySalaryTitle": "Salariu",
    "monthlySalaryDescription": "Introdu salariul tău brut lunar și salariul minim actual din Polonia.",
    "monthlySalaryLabel": "Salariu brut lunar (PLN)",
    "minimumWageLabel": "Salariul minim actual în Polonia (PLN)",
    "personalInfoTitle": "Despre tine",
    "personalInfoDescription": "Necesar doar pentru o estimare aproximativă a sumei nete.",
    "isUnder26Label": "Nu am încă 26 de ani",
    "ppkEnabledLabel": "Particip la PPK"
```

- [ ] **Step 2: Replace the contract schema and default values**

In `client/features/onboarding/ui/OnboardingWizard.tsx`, replace the `contractSchema` (current lines 132-140) with:

```ts
  const contractSchema = z.object({
    monthlySalary: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
      z.number().min(0.01, tv('positive')),
    ),
    minimumWage: requiredNumber({ required: tv('required'), number: tv('number') }).pipe(
      z.number().min(0.01, tv('positive')),
    ),
    isUnder26: z.boolean(),
    ppkEnabled: z.boolean(),
    akordThresholds: z.array(akordThresholdSchema).min(1),
  });
```

Replace `contractForm`'s `defaultValues` (current lines 179-189) with:

```ts
    defaultValues: {
      monthlySalary: '' as unknown as undefined,
      minimumWage: '' as unknown as undefined,
      isUnder26: false,
      ppkEnabled: false,
      akordThresholds: [
        { level: 1, minValue: '0' as unknown as undefined, maxValue: '99.99' as unknown as undefined, rate: '0' as unknown as undefined },
        { level: 2, minValue: '100' as unknown as undefined, maxValue: '149.99' as unknown as undefined, rate: '0.05' as unknown as undefined },
        { level: 3, minValue: '150' as unknown as undefined, maxValue: '999999' as unknown as undefined, rate: '0.06' as unknown as undefined },
      ],
    },
```

Replace the `useEffect` that resets `contractForm` from `contractSettingsQuery.data` (current lines 205-221) with:

```ts
  useEffect(() => {
    if (!contractSettingsQuery.data) return;
    const settings = contractSettingsQuery.data;
    contractForm.reset({
      monthlySalary: String(settings.monthlySalary) as unknown as undefined,
      minimumWage: String(settings.minimumWage) as unknown as undefined,
      isUnder26: settings.isUnder26,
      ppkEnabled: settings.ppkEnabled,
      akordThresholds: settings.akordThresholds.map((th) => ({
        level: th.level,
        minValue: String(th.minValue) as unknown as undefined,
        maxValue: String(th.maxValue) as unknown as undefined,
        rate: String(th.rate) as unknown as undefined,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractSettingsQuery.data]);
```

- [ ] **Step 3: Update the `next()` step-validation logic**

Replace the `next()` function (current lines 246-256) with:

```ts
  async function next() {
    if (employmentType === 'umowa_o_prace' && step === 2) {
      const valid = await contractForm.trigger(['monthlySalary', 'minimumWage']);
      if (!valid) return;
    }
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  }
```

(Step 3, "about you," has no required fields — both are booleans with sensible defaults — so it needs no `trigger()` call before advancing, unlike the old overtime-rate step.)

- [ ] **Step 4: Replace the step-2 JSX (salary) and step-3 JSX (personal info)**

Replace the `employmentType === 'umowa_o_prace' && step === 2` block (current lines 392-445) with:

```tsx
                {employmentType === 'umowa_o_prace' && step === 2 && (
                  <>
                    <CardHeader>
                      <CardTitle>{t('monthlySalaryTitle')}</CardTitle>
                      <CardDescription>{t('monthlySalaryDescription')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3 sm:space-y-4">
                      <FormField
                        control={contractForm.control}
                        name="monthlySalary"
                        render={({ field }) => (
                          <FormItem>
                            <Label htmlFor="monthly-salary">{t('monthlySalaryLabel')}</Label>
                            <FormControl>
                              <Input
                                id="monthly-salary"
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
                        name="minimumWage"
                        render={({ field }) => (
                          <FormItem>
                            <Label htmlFor="minimum-wage">{t('minimumWageLabel')}</Label>
                            <FormControl>
                              <Input
                                id="minimum-wage"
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
```

Replace the `employmentType === 'umowa_o_prace' && step === 3` block (current lines 447-500) with:

```tsx
                {employmentType === 'umowa_o_prace' && step === 3 && (
                  <>
                    <CardHeader>
                      <CardTitle>{t('personalInfoTitle')}</CardTitle>
                      <CardDescription>{t('personalInfoDescription')}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 sm:space-y-6">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="is-under-26">{t('isUnder26Label')}</Label>
                        <Switch
                          id="is-under-26"
                          checked={contractForm.watch('isUnder26')}
                          onCheckedChange={(v) =>
                            contractForm.setValue('isUnder26', v, { shouldValidate: false })
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="ppk-enabled">{t('ppkEnabledLabel')}</Label>
                        <Switch
                          id="ppk-enabled"
                          checked={contractForm.watch('ppkEnabled')}
                          onCheckedChange={(v) =>
                            contractForm.setValue('ppkEnabled', v, { shouldValidate: false })
                          }
                        />
                      </div>
                    </CardContent>
                  </>
                )}
```

- [ ] **Step 5: Update `onValidContract`'s DTO mapping**

Replace the `updateContractSettingsMutation.mutateAsync({...})` call inside `onValidContract` (current lines 322-333) with:

```ts
      await updateContractSettingsMutation.mutateAsync({
        monthlySalary: data.monthlySalary,
        minimumWage: data.minimumWage,
        isUnder26: data.isUnder26,
        ppkEnabled: data.ppkEnabled,
        akordThresholds: data.akordThresholds.map((th, i) => ({
          level: i + 1,
          minValue: th.minValue,
          maxValue: th.maxValue,
          rate: th.rate,
        })),
      });
```

- [ ] **Step 6: Verify client typecheck**

Run: `cd client && npx tsc --noEmit`
Expected: no errors in `OnboardingWizard.tsx`. Errors may remain in `ProfileForm.tsx` (Task 12).

- [ ] **Step 7: Manual verification**

Run `cd client && npm run dev` (and `cd server && npm run start:dev` if not already running), register a fresh test account, choose "Umowa o pracę," fill step 2 (monthly salary, minimum wage), step 3 (toggle both switches), confirm step 4's akord table still works, finish, and confirm you land on `/dashboard`.

- [ ] **Step 8: Run client test suite**

Run: `cd client && npx vitest run`
Expected: no regressions (no existing test directly exercises these steps' JSX, so this mainly confirms nothing else broke).

- [ ] **Step 9: Commit**

```bash
git add client/features/onboarding client/messages
git commit -m "feat(onboarding): collect monthly salary and personal info instead of flat rates"
```

---

### Task 12: Profile — mirror the same field replacement

**Files:**
- Modify: `client/features/profile-form/ui/ProfileForm.tsx`

**Interfaces:**
- Consumes: `ContractSettings`/`UpdateContractSettingsDto` (Task 10), same `contractSchema` shape as Task 11.

- [ ] **Step 1: Replace the contract schema and default values**

In `client/features/profile-form/ui/ProfileForm.tsx`, replace the `contractSchema` (current lines 124-132) with the identical schema from Task 11 Step 2 (same field names/validation).

Replace `contractForm`'s `defaultValues` (current lines 162-168) with:

```ts
    defaultValues: {
      monthlySalary: '' as unknown as undefined,
      minimumWage: '' as unknown as undefined,
      isUnder26: false,
      ppkEnabled: false,
      akordThresholds: [],
    },
```

Replace the `useEffect` resetting `contractForm` from `contractSettingsQuery.data` (current lines 212-228) with the same reset shape as Task 11's onboarding effect (Task 11 Step 2's `contractForm.reset({...})` body, unchanged field mapping).

- [ ] **Step 2: Replace the contract-branch JSX fields**

Replace the four `FormField`s for `grossRate`/`nightBonusRate`/`overtimeDayRate`/`overtimeNightRate` (current lines 630-719, inside the `employmentType === 'umowa_o_prace'` branch, before the akord `ThresholdsFieldArray`) with:

```tsx
                <FormField
                  control={contractForm.control}
                  name="monthlySalary"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-monthly-salary">
                        {tOnboarding('monthlySalaryLabel')}
                      </Label>
                      <FormControl>
                        <Input
                          id="profile-monthly-salary"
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
                  name="minimumWage"
                  render={({ field }) => (
                    <FormItem>
                      <Label htmlFor="profile-minimum-wage">
                        {tOnboarding('minimumWageLabel')}
                      </Label>
                      <FormControl>
                        <Input
                          id="profile-minimum-wage"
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
                <div className="flex items-center justify-between">
                  <Label htmlFor="profile-is-under-26">{tOnboarding('isUnder26Label')}</Label>
                  <Switch
                    id="profile-is-under-26"
                    checked={contractForm.watch('isUnder26')}
                    onCheckedChange={(v) =>
                      contractForm.setValue('isUnder26', v, { shouldValidate: false })
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="profile-ppk-enabled">{tOnboarding('ppkEnabledLabel')}</Label>
                  <Switch
                    id="profile-ppk-enabled"
                    checked={contractForm.watch('ppkEnabled')}
                    onCheckedChange={(v) =>
                      contractForm.setValue('ppkEnabled', v, { shouldValidate: false })
                    }
                  />
                </div>
```

- [ ] **Step 3: Update `onValidContract`'s DTO mapping**

Replace the `dto: UpdateContractSettingsDto = {...}` construction inside `onValidContract` (current lines 308-319) with:

```ts
    const dto: UpdateContractSettingsDto = {
      monthlySalary: data.monthlySalary,
      minimumWage: data.minimumWage,
      isUnder26: data.isUnder26,
      ppkEnabled: data.ppkEnabled,
      akordThresholds: data.akordThresholds.map((th, i) => ({
        level: i + 1,
        minValue: th.minValue,
        maxValue: th.maxValue,
        rate: th.rate,
      })),
    };
```

- [ ] **Step 4: Verify client typecheck**

Run: `cd client && npx tsc --noEmit`
Expected: clean, no errors anywhere.

- [ ] **Step 5: Manual verification**

With the dev server running, open `/profile` for the umowa_o_prace test user from Task 11, confirm the salary/minimum-wage/switches fields show the saved values, change them, save, reload the page, confirm they persist.

- [ ] **Step 6: Run client test suite**

Run: `cd client && npx vitest run`
Expected: no regressions.

- [ ] **Step 7: Commit**

```bash
git add client/features/profile-form/ui/ProfileForm.tsx
git commit -m "feat(profile): collect monthly salary and personal info instead of flat rates"
```

---

### Task 13: Dashboard — show approximate net salary

**Files:**
- Modify: `client/widgets/threshold-widget/ui/ThresholdWidget.tsx`
- Modify: `client/messages/{uk,en,pl,ro}.json`

**Interfaces:**
- Consumes: `MonthlySummary.netTotal` (Task 10).

- [ ] **Step 1: Add translation keys to all four locale files**

In the `dashboard` section of each locale file:

uk.json:
```json
    "netSalaryLabel": "Орієнтовно на руки (netto)",
    "netSalaryDisclaimer": "Орієнтовна сума, може відрізнятись залежно від індивідуальної ситуації"
```
en.json:
```json
    "netSalaryLabel": "Estimated take-home (net)",
    "netSalaryDisclaimer": "Approximate amount, may vary depending on your individual situation"
```
pl.json:
```json
    "netSalaryLabel": "Orientacyjnie na rękę (netto)",
    "netSalaryDisclaimer": "Kwota orientacyjna, może się różnić w zależności od indywidualnej sytuacji"
```
ro.json:
```json
    "netSalaryLabel": "Estimare netă",
    "netSalaryDisclaimer": "Sumă orientativă, poate varia în funcție de situația individuală"
```

- [ ] **Step 2: Read the current `ThresholdWidget.tsx` in full**

Read `client/widgets/threshold-widget/ui/ThresholdWidget.tsx` to find the exact current `StatItem` grid structure (it renders `currentRate`, conditionally `nightBonusRate`/`housingBonusAmount`, `pointsBuffer`, etc. inside a `<div className="grid ...">`) and the icon imports at the top.

- [ ] **Step 3: Add the net-salary stat item**

Add `Wallet` to the `lucide-react` import list at the top of the file (alongside `Gauge, Coins, Moon, Home, PiggyBank, Zap, Clock, CalendarDays, Timer, Rocket`).

Add a new `StatItem`, gated on `settings.employmentType === 'umowa_o_prace'` and `monthly.netTotal !== null`, inside the existing stat grid (right after the `currentRate` `StatItem`, before the conditional `nightBonusRate`/`housingBonusAmount` ones — those never render for contract users anyway since `nightBonusEnabled`/`housingBonusEnabled` stay `false` on `UserSettings` for `umowa_o_prace` accounts):

```tsx
          {settings.employmentType === 'umowa_o_prace' && monthly.netTotal !== null && (
            <StatItem
              icon={Wallet}
              label={t('netSalaryLabel')}
              value={`${formatNumber(monthly.netTotal)} PLN`}
            />
          )}
```

Add the disclaimer text right after the stat grid's closing `</div>` (still inside the `CardContent`), gated the same way:

```tsx
        {settings.employmentType === 'umowa_o_prace' && monthly.netTotal !== null && (
          <p className="text-[10px] text-muted-foreground sm:text-xs">
            {t('netSalaryDisclaimer')}
          </p>
        )}
```

- [ ] **Step 4: Verify client typecheck**

Run: `cd client && npx tsc --noEmit`
Expected: clean.

- [ ] **Step 5: Manual verification**

With the dev server running and the umowa_o_prace test user having at least one logged entry, open `/dashboard`, confirm the "Орієнтовно на руки" stat appears with a plausible PLN figure below the gross total, alongside the disclaimer text. Switch a test account to zlecenie and confirm the stat does NOT appear.

- [ ] **Step 6: Run client test suite**

Run: `cd client && npx vitest run`
Expected: no regressions.

- [ ] **Step 7: Commit**

```bash
git add client/widgets/threshold-widget client/messages
git commit -m "feat(dashboard): show approximate net salary for umowa o pracę"
```

---

### Task 14: Final integration verification

**Files:** none (verification only)

- [ ] **Step 1: Full server test suite**

Run: `cd server && npx jest`
Expected: all suites pass, including the 2 new modules (`working-hours-norm.spec.ts`, `net-salary.util.spec.ts`) and every updated spec.

- [ ] **Step 2: Full server typecheck and build**

Run: `cd server && npx tsc --noEmit && npm run build`
Expected: no errors.

- [ ] **Step 3: Full client test suite and typecheck**

Run: `cd client && npx tsc --noEmit && npx vitest run`
Expected: all pass.

- [ ] **Step 4: Live end-to-end smoke test against the real 2026 figures**

With both dev servers running (or a rebuilt/restarted production server pointed at the local dev DB), exercise the full flow via direct API calls (register → set `employmentType: 'umowa_o_prace'` → `PUT /contract-settings` with `monthlySalary: 5000, minimumWage: 4806` and default akord thresholds → log a shift with known hours/night/overtime split for a month whose working-hours norm you know from the table (e.g. April 2026 = 168h) → `GET /entries?month=2026-04` → hand-verify `nightBonus`, `overtimeBonus`, `monthly.basePay` (must equal exactly `5000`, not scaled by hours), and `monthly.netTotal` against the formulas in this plan's Task 8. Clean up the test account afterward (`DELETE /users/me`).

- [ ] **Step 5: Commit (only if Steps 1-4 required fixes)**

```bash
git add -A
git commit -m "fix: address issues found during final verification"
```

(Skip this commit if no fixes were needed.)
