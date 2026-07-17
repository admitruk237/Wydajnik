# Points Counter Auto-Diff Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a client-only helper input to the daily entry form that lets a `'points'` user type the raw counter reading from their workplace counter, and have the app compute and fill in the existing "Кількість пунктів" field automatically — plus default the entry date to yesterday.

**Architecture:** Two small pure functions in `features/entry-form/model/` do the math (sum of already-recorded points earlier in the month, and the diff-or-reset comparison). `EntryForm.tsx` wires them to a new, non-submitted local input and calls `form.setValue('totalValue', ...)`. No backend, DTO, or database changes — see `docs/superpowers/specs/2026-07-17-points-counter-auto-diff-design.md`.

**Tech Stack:** Next.js client (FSD), react-hook-form + zod, next-intl, Vitest + Testing Library.

## Global Constraints

- No backend/DTO/database changes at all — this is a client-only feature (spec §2).
- Applies only when `productivityMeasure === 'points'`; `'packages'` mode is untouched (spec §2).
- No `any`; explicit types everywhere (AGENTS.md).
- Regular function declarations only for components/hooks, no arrow components (AGENTS.md).
- New UI strings added to **all four** locale files: `uk.json`, `en.json`, `pl.json`, `ro.json` (existing project convention).
- Commit messages: Conventional Commits `type(scope): description`, scope `entry-form` (`.claude/rules/git.md`). Never commit without explicit user approval — this plan's commit steps assume the user has already approved the branch's autonomous execution; if not, pause and ask before each commit.
- Client tests: Vitest, co-located `*.test.ts(x)` next to the unit (`.claude/rules/testing.md`).

---

### Task 1: Pure calculation helpers — prior-days sum and counter diff

**Files:**
- Create: `client/features/entry-form/model/counterDiff.ts`
- Test: `client/features/entry-form/model/counterDiff.test.ts`

**Interfaces:**
- Consumes: `DailyEntryRow` type from `@/entities/entry` (fields used: `date: string`, `totalValue: number`).
- Produces: `sumPriorDaysTotal(days: DailyEntryRow[], date: string): number` and `computeCounterDiff(counterValue: number, priorDaysTotal: number): number` — both consumed by Task 4.

- [ ] **Step 1: Write the failing test**

Create `client/features/entry-form/model/counterDiff.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { sumPriorDaysTotal, computeCounterDiff } from './counterDiff';
import type { DailyEntryRow } from '@/entities/entry';

function makeDay(date: string, totalValue: number): DailyEntryRow {
  return {
    id: date,
    date,
    totalValue,
    hoursWorked: 8,
    nightHours: 0,
    overtimeDayHours: 0,
    overtimeNightHours: 0,
    startTime: '06:00',
    endTime: '14:00',
    result: {
      productivity: null,
      threshold: null,
      basePay: 0,
      nightBonus: 0,
      housingBonus: 0,
      overtimeBonus: 0,
      akordBonus: 0,
      total: 0,
    },
  };
}

describe('sumPriorDaysTotal', () => {
  it('sums totalValue only for days before the given date', () => {
    const days = [
      makeDay('2026-07-15', 100),
      makeDay('2026-07-16', 50),
      makeDay('2026-07-17', 30),
    ];
    expect(sumPriorDaysTotal(days, '2026-07-17')).toBe(150);
  });

  it('returns 0 when there are no prior days', () => {
    const days = [makeDay('2026-07-17', 30)];
    expect(sumPriorDaysTotal(days, '2026-07-01')).toBe(0);
  });

  it('ignores days on or after the given date', () => {
    const days = [makeDay('2026-07-17', 30), makeDay('2026-07-18', 40)];
    expect(sumPriorDaysTotal(days, '2026-07-17')).toBe(0);
  });
});

describe('computeCounterDiff', () => {
  it('returns the difference when the counter is greater than the prior total', () => {
    expect(computeCounterDiff(48350, 48200)).toBe(150);
  });

  it('returns the counter value as-is when it equals the prior total', () => {
    expect(computeCounterDiff(48200, 48200)).toBe(48200);
  });

  it('returns the counter value as-is when it is less than the prior total (reset)', () => {
    expect(computeCounterDiff(120, 48200)).toBe(120);
  });

  it('returns the full counter value when there is no prior total', () => {
    expect(computeCounterDiff(150, 0)).toBe(150);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd client && npx vitest run features/entry-form/model/counterDiff.test.ts`
Expected: FAIL — `counterDiff.ts` does not exist yet (module not found).

- [ ] **Step 3: Write the minimal implementation**

Create `client/features/entry-form/model/counterDiff.ts`:

```ts
import type { DailyEntryRow } from '@/entities/entry';

/** Sum of `totalValue` for every day strictly before `date` within the same loaded month. */
export function sumPriorDaysTotal(days: DailyEntryRow[], date: string): number {
  return days
    .filter((day) => day.date < date)
    .reduce((sum, day) => sum + day.totalValue, 0);
}

/**
 * Diffs a raw workplace counter reading against the points already recorded
 * earlier in the month. If the reading is not greater than that running
 * total, the counter has reset (or this is the first entry) — the reading
 * itself becomes the day's points as-is, no subtraction.
 */
export function computeCounterDiff(counterValue: number, priorDaysTotal: number): number {
  if (counterValue <= priorDaysTotal) return counterValue;
  return counterValue - priorDaysTotal;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `cd client && npx vitest run features/entry-form/model/counterDiff.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add client/features/entry-form/model/counterDiff.ts client/features/entry-form/model/counterDiff.test.ts
git commit -m "feat(entry-form): add counter diff calculation helpers"
```

---

### Task 2: Default entry date is yesterday, not today

**Files:**
- Modify: `client/features/entry-form/ui/EntryForm.tsx:241-244` (the `defaultDate` function)
- Test: `client/features/entry-form/ui/EntryForm.test.tsx`

**Interfaces:**
- Produces: `defaultDate(): string` (unchanged signature) — already consumed by `client/app/[locale]/dashboard/page.tsx`; no caller changes needed.

- [ ] **Step 1: Write the failing test**

Create `client/features/entry-form/ui/EntryForm.test.tsx`:

```tsx
import { describe, it, expect, afterEach, vi } from 'vitest';
import { defaultDate } from './EntryForm';

describe('defaultDate', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the previous calendar day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 17)); // July 17, 2026
    expect(defaultDate()).toBe('2026-07-16');
  });

  it('rolls back across a month boundary', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 7, 1)); // Aug 1, 2026
    expect(defaultDate()).toBe('2026-07-31');
  });

  it('rolls back across a year boundary', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1)); // Jan 1, 2026
    expect(defaultDate()).toBe('2025-12-31');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `cd client && npx vitest run features/entry-form/ui/EntryForm.test.tsx`
Expected: FAIL — `defaultDate()` currently returns today's date, e.g. `'2026-07-17'` instead of `'2026-07-16'`.

- [ ] **Step 3: Write the minimal implementation**

In `client/features/entry-form/ui/EntryForm.tsx`, replace the existing `defaultDate` function (currently lines 241-244):

```ts
export function defaultDate(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return `${currentMonthString(yesterday)}-${String(yesterday.getDate()).padStart(2, '0')}`;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `cd client && npx vitest run features/entry-form/ui/EntryForm.test.tsx`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add client/features/entry-form/ui/EntryForm.tsx client/features/entry-form/ui/EntryForm.test.tsx
git commit -m "fix(entry-form): default new entries to yesterday's date

Points are only known the morning after a shift, so today's counter
reading reflects yesterday's work."
```

---

### Task 3: Add translation keys for the counter input

**Files:**
- Modify: `client/messages/uk.json:185`
- Modify: `client/messages/en.json:185`
- Modify: `client/messages/pl.json:185`
- Modify: `client/messages/ro.json:185`

**Interfaces:**
- Produces: `log.counterValue` and `log.counterValueHint` keys, consumed by Task 4 via `useTranslations('log')`.

- [ ] **Step 1: Add the keys to `client/messages/uk.json`**

Insert after the `"totalValuePackages"` line (currently line 185) inside the `"log"` object:

```json
    "counterValue": "Лічильник сьогодні",
    "counterValueHint": "Введи число, яке зараз показує лічильник на заводі — застосунок порахує різницю за сьогодні і підставить у поле кількості пунктів.",
```

- [ ] **Step 2: Add the keys to `client/messages/en.json`**

Insert after the `"totalValuePackages"` line (currently line 185) inside the `"log"` object:

```json
    "counterValue": "Today's counter",
    "counterValueHint": "Enter the number your workplace counter shows right now — the app will calculate today's difference and fill it into the points field.",
```

- [ ] **Step 3: Add the keys to `client/messages/pl.json`**

Insert after the `"totalValuePackages"` line (currently line 185) inside the `"log"` object:

```json
    "counterValue": "Dzisiejszy licznik",
    "counterValueHint": "Wpisz liczbę, którą teraz pokazuje licznik w pracy — aplikacja obliczy dzisiejszą różnicę i wpisze ją w pole liczby punktów.",
```

- [ ] **Step 4: Add the keys to `client/messages/ro.json`**

Insert after the `"totalValuePackages"` line (currently line 185) inside the `"log"` object:

```json
    "counterValue": "Contorul de azi",
    "counterValueHint": "Introdu numărul afișat acum de contorul de la locul de muncă — aplicația va calcula diferența de azi și o va completa în câmpul cu numărul de puncte.",
```

- [ ] **Step 5: Verify all four JSON files are still valid**

Run: `cd client && node -e "['uk','en','pl','ro'].forEach(l => JSON.parse(require('fs').readFileSync('messages/'+l+'.json','utf8')))"`
Expected: no output, exit code 0 (all four parse cleanly).

- [ ] **Step 6: Commit**

```bash
git add client/messages/uk.json client/messages/en.json client/messages/pl.json client/messages/ro.json
git commit -m "feat(entry-form): add translations for counter input"
```

---

### Task 4: Wire the counter input into EntryForm

**Files:**
- Modify: `client/features/entry-form/ui/EntryForm.tsx`

**Interfaces:**
- Consumes: `sumPriorDaysTotal`, `computeCounterDiff` from `../model/counterDiff` (Task 1); `log.counterValue`, `log.counterValueHint` translation keys (Task 3).
- Produces: nothing new for later tasks — this is the last task.

- [ ] **Step 1: Import the new helpers**

In `client/features/entry-form/ui/EntryForm.tsx`, add near the other local imports (after the `DATE_PICKER_LOCALES` import):

```ts
import { sumPriorDaysTotal, computeCounterDiff } from '../model/counterDiff';
```

- [ ] **Step 2: Add local state for the counter input**

Inside `EntryForm`, right after the existing `const [calendarOpen, setCalendarOpen] = useState(false);` line, add:

```ts
const [counterValue, setCounterValue] = useState('');
```

- [ ] **Step 3: Reset the counter input whenever the form is reset**

In the existing `useEffect` that prefills/resets the form (the one with dependency array `[date, monthQuery.data]`), add `setCounterValue('');` inside both branches, so it clears exactly when the form itself resets (matching the existing "don't wipe a date correction" behavior) and never otherwise:

```ts
useEffect(() => {
    if (!monthQuery.data) return;
    const existing = monthQuery.data.days.find((day) => day.date === date);
    if (existing) {
      setCounterValue('');
      form.reset({
        date,
        totalValue: String(existing.totalValue) as unknown as undefined,
        startTime: existing.startTime,
        endTime: existing.endTime,
      });
    } else if (!hasPrefilledOnce.current) {
      setCounterValue('');
      form.reset({
        date,
        totalValue: '' as unknown as undefined,
        startTime: '',
        endTime: '',
      });
    }
    hasPrefilledOnce.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, monthQuery.data]);
```

- [ ] **Step 4: Add the change handler**

Right after the `totalValueLabel` computation (before `const upsertEntryMutation = ...`), add:

```ts
function handleCounterValueChange(raw: string) {
    setCounterValue(raw);
    const parsed = Number(raw);
    if (raw === '' || Number.isNaN(parsed)) return;
    const priorDaysTotal = sumPriorDaysTotal(monthQuery.data?.days ?? [], date);
    const diff = computeCounterDiff(parsed, priorDaysTotal);
    form.setValue('totalValue', String(diff));
}
```

- [ ] **Step 5: Render the new input, points mode only**

In the JSX, insert this block right after the date `Popover` closes and before the `totalValue` `FormField`:

```tsx
{productivityMeasure === 'points' && (
  <div className="space-y-1">
    <Label htmlFor="counterValue">{t('counterValue')}</Label>
    <Input
      id="counterValue"
      type="number"
      inputMode="decimal"
      step="0.01"
      min="0"
      value={counterValue}
      onChange={(e) => handleCounterValueChange(e.target.value)}
    />
    <p className="text-sm text-muted-foreground">{t('counterValueHint')}</p>
  </div>
)}
```

- [ ] **Step 6: Type-check the client**

Run: `cd client && npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Manual verification**

Run: `cd client && npm run dev`, open the dashboard, open "Add entry" for a `'points'`-mode account:
- Confirm the date defaults to yesterday.
- Confirm a new "Лічильник сьогодні" (or locale equivalent) field appears above "Кількість пунктів", with hint text.
- Type a counter value greater than the sum of prior days this month → "Кількість пунктів" fills with the difference.
- Type a counter value smaller than that sum → "Кількість пунктів" fills with the raw value entered.
- Switch the date picker to a different day → the counter field clears; "Кількість пунктів" still reflects whatever was loaded/typed for the new date (no unrelated wipe).
- Confirm `'packages'`-mode accounts see no new field and behave exactly as before.

Stop the dev server after verifying (`Ctrl+C`).

- [ ] **Step 8: Commit**

```bash
git add client/features/entry-form/ui/EntryForm.tsx
git commit -m "feat(entry-form): auto-fill daily points from a counter reading"
```
