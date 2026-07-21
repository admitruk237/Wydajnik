# EntryForm Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move all of `EntryForm.tsx`'s state/effects/handlers into a `useEntryForm` model hook, extract its two pure helpers (`formatTimeInput`, `defaultDate`) into `model/`, and split its JSX into `EntryDateField`/`SuspiciousValueDialog` components — mirroring the `LoginRegisterCard` refactor done earlier this session.

**Architecture:** Three tasks, each leaving the app compiling and green. Task 1 extracts the two pure helpers (lowest risk, no behavior change). Task 2 extracts all stateful logic into `useEntryForm` (covered by its first `renderHook` tests) while leaving the JSX inline. Task 3 splits that same JSX into two focused components, wiring them to the hook's return value.

**Tech Stack:** Next.js (App Router), React, TypeScript, react-hook-form + zod, TanStack Query, next-intl, Vitest + Testing Library.

## Global Constraints

- NEVER `any`. Type everything explicitly (`code-quality.md`).
- Component props use `interface` named `Props`.
- Regular function declarations only for components/hooks (`components.md`).
- FSD import direction: business logic lives in `model/`, not in UI components (`features.md`).
- No visual or behavioral change intended anywhere in this plan.
- Handlers named `handle*`; business callback props named `on*` (`naming.md`) — raw `useState` setters passed straight through keep their `set*` name (no wrapping logic to name).
- Client tests: Vitest + Testing Library, one `describe` per file, one `it` per behavior, mock at the module boundary (`testing.md`).
- `useTranslations` has no `NextIntlClientProvider` in these hook tests — mock `next-intl` itself (`vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }))`), matching what `useAuthTabs.test.ts` already does in this codebase — a bare `renderHook` wrapper throws otherwise.

---

### Task 1: Extract `formatTimeInput` and `defaultDate` into `model/`

**Files:**
- Create: `client/features/entry-form/model/formatTimeInput.ts`
- Create: `client/features/entry-form/model/formatTimeInput.test.ts`
- Create: `client/features/entry-form/model/defaultDate.ts`
- Create: `client/features/entry-form/model/defaultDate.test.ts`
- Modify: `client/features/entry-form/ui/EntryForm.tsx`
- Modify: `client/features/entry-form/index.ts`
- Delete: `client/features/entry-form/ui/EntryForm.test.tsx`

**Interfaces:**
- Produces: `formatTimeInput(raw: string): string` from `client/features/entry-form/model/formatTimeInput.ts`. `defaultDate(): string` from `client/features/entry-form/model/defaultDate.ts`.

- [ ] **Step 1: Write the failing test for `formatTimeInput`**

Create `client/features/entry-form/model/formatTimeInput.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { formatTimeInput } from './formatTimeInput';

describe('formatTimeInput', () => {
  it('passes through digits when there are 2 or fewer', () => {
    expect(formatTimeInput('1')).toBe('1');
    expect(formatTimeInput('17')).toBe('17');
  });

  it('inserts a colon after the second digit', () => {
    expect(formatTimeInput('1700')).toBe('17:00');
  });

  it('strips non-digit characters before formatting', () => {
    expect(formatTimeInput('17:0a0')).toBe('17:00');
  });

  it('truncates to 4 digits', () => {
    expect(formatTimeInput('170099')).toBe('17:00');
  });

  it('returns an empty string for empty input', () => {
    expect(formatTimeInput('')).toBe('');
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd client && npx vitest run features/entry-form/model/formatTimeInput.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Create `formatTimeInput.ts`**

Create `client/features/entry-form/model/formatTimeInput.ts`:

```ts
export function formatTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}
```

- [ ] **Step 4: Run it to verify it passes**

Run: `npx vitest run features/entry-form/model/formatTimeInput.test.ts`
Expected: PASS (5 tests).

- [ ] **Step 5: Move the `defaultDate` tests**

Create `client/features/entry-form/model/defaultDate.test.ts` (moved verbatim from `ui/EntryForm.test.tsx`, only the import path changes):

```ts
import { describe, it, expect, afterEach, vi } from 'vitest';
import { defaultDate } from './defaultDate';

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

Delete `client/features/entry-form/ui/EntryForm.test.tsx` — its only content just moved here.

- [ ] **Step 6: Run it to verify it fails**

Run: `npx vitest run features/entry-form/model/defaultDate.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 7: Create `defaultDate.ts`**

Create `client/features/entry-form/model/defaultDate.ts`:

```ts
import { currentMonthString } from '@/entities/entry';

export function defaultDate(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return `${currentMonthString(yesterday)}-${String(yesterday.getDate()).padStart(2, '0')}`;
}
```

- [ ] **Step 8: Run it to verify it passes**

Run: `npx vitest run features/entry-form/model/defaultDate.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 9: Remove both functions from `EntryForm.tsx`, wire up the new import**

In `client/features/entry-form/ui/EntryForm.tsx`:

Change the `@/entities/entry` import (drop `currentMonthString`, no longer used in this file):

```tsx
import {
  useMonthQuery,
  useUpsertEntryMutation,
  IMPLAUSIBLE_DAILY_POINTS,
} from '@/entities/entry';
```

Add an import for the extracted helper, right after the `counterDiff` import:

```tsx
import { sumPriorDaysTotal, computeCounterDiff } from '../model/counterDiff';
import { formatTimeInput } from '../model/formatTimeInput';
```

Delete the `formatTimeInput` function definition (keep `isFutureDate` — it moves in Task 3):

```tsx
// DELETE this whole function:
function formatTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}
```

Delete the `defaultDate` export at the very end of the file (the last 5 lines):

```tsx
// DELETE this whole function:
export function defaultDate(): string {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return `${currentMonthString(yesterday)}-${String(yesterday.getDate()).padStart(2, '0')}`;
}
```

- [ ] **Step 10: Update `index.ts`**

Replace in `client/features/entry-form/index.ts`:

```ts
export { EntryForm, defaultDate } from './ui/EntryForm';
```

with:

```ts
export { EntryForm } from './ui/EntryForm';
export { defaultDate } from './model/defaultDate';
```

- [ ] **Step 11: Type-check, lint, run the full suite**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/entry-form`
Expected: no output.

Run: `npx vitest run`
Expected: all tests pass (same total as before, since 3 `defaultDate` tests moved and 5 new `formatTimeInput` tests were added — net +5).

- [ ] **Step 12: Commit**

```bash
git add client/features/entry-form/model/formatTimeInput.ts client/features/entry-form/model/formatTimeInput.test.ts client/features/entry-form/model/defaultDate.ts client/features/entry-form/model/defaultDate.test.ts client/features/entry-form/ui/EntryForm.tsx client/features/entry-form/index.ts
git rm client/features/entry-form/ui/EntryForm.test.tsx
git commit -m "refactor(client): extract formatTimeInput and defaultDate into entry-form model/"
```

---

### Task 2: Extract `useEntryForm` hook

**Files:**
- Create: `client/features/entry-form/model/useEntryForm.ts`
- Create: `client/features/entry-form/model/useEntryForm.test.ts`
- Modify: `client/features/entry-form/ui/EntryForm.tsx`

**Interfaces:**
- Consumes: `sumPriorDaysTotal`/`computeCounterDiff` (existing, `./counterDiff`, unchanged), `createEntryFormSchema`/`EntryFormInput`/`EntryFormOutput` (existing, `./schema`, unchanged), `useMonthQuery`/`useUpsertEntryMutation`/`IMPLAUSIBLE_DAILY_POINTS` (existing, `@/entities/entry`, unchanged).
- Produces: `useEntryForm(initialDate: string, onSaved: () => void)` returning `{ date: string; calendarOpen: boolean; setCalendarOpen: (open: boolean) => void; handleDateSelect: (selected: Date) => void; handleFutureDateClick: () => void; counterValue: string; handleCounterValueChange: (raw: string) => void; form: UseFormReturn<EntryFormInput, unknown, EntryFormOutput>; onValid: (data: EntryFormOutput) => Promise<void>; pendingConfirmValue: EntryFormOutput | null; handleCancelSuspiciousValue: () => void; handleConfirmSuspiciousValue: () => Promise<void> }`, exported from `client/features/entry-form/model/useEntryForm.ts`.

- [ ] **Step 1: Write the failing test**

Create `client/features/entry-form/model/useEntryForm.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { useEntryForm } from './useEntryForm';
import * as entryApi from '@/entities/entry';
import type { DailyEntryRow, MonthResponse } from '@/entities/entry';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/entities/entry', async () => {
  const actual = await vi.importActual<typeof entryApi>('@/entities/entry');
  return {
    ...actual,
    useMonthQuery: vi.fn(),
    useUpsertEntryMutation: vi.fn(),
  };
});

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

function makeDay(overrides: Partial<DailyEntryRow> = {}): DailyEntryRow {
  return {
    id: 'd1',
    date: '2026-07-15',
    totalValue: 100,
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
    ...overrides,
  };
}

function makeMonthResponse(days: DailyEntryRow[]): MonthResponse {
  return {
    days,
    monthly: {
      totalValue: 0,
      totalHours: 0,
      totalNightHours: 0,
      totalOvertimeDayHours: 0,
      totalOvertimeNightHours: 0,
      customBonusesTotal: 0,
      productivity: null,
      threshold: null,
      basePay: 0,
      nightBonus: 0,
      housingBonus: 0,
      overtimeBonus: 0,
      akordBonus: 0,
      total: 0,
      netTotal: null,
    },
    widgets: {
      currentThreshold: null,
      nextThreshold: null,
      productivity: null,
      paymentType: 'per_hour',
      avgDailyHours: null,
      pointsBuffer: null,
      pointsBufferPerHour: null,
      pointsToNext: null,
    },
  };
}

describe('useEntryForm', () => {
  const onSaved = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('prefills the form when the selected date already has an entry', () => {
    const existing = makeDay({
      date: '2026-07-15',
      totalValue: 250,
      startTime: '07:00',
      endTime: '15:00',
    });
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({
      data: makeMonthResponse([existing]),
    } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    expect(result.current.form.getValues('totalValue')).toBe('250');
    expect(result.current.form.getValues('startTime')).toBe('07:00');
    expect(result.current.form.getValues('endTime')).toBe('15:00');
  });

  it("recomputes totalValue once month data loads, subtracting the prior days' total", () => {
    const priorDay = makeDay({ date: '2026-07-14', totalValue: 13000 });
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({
      data: makeMonthResponse([priorDay]),
    } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    act(() => {
      result.current.handleCounterValueChange('14500');
    });

    expect(result.current.form.getValues('totalValue')).toBe('1500');
  });

  it('saves directly when the value is not implausible', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({ data: makeMonthResponse([]) } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    await act(async () => {
      await result.current.onValid({
        date: '2026-07-15',
        totalValue: 200,
        startTime: '06:00',
        endTime: '14:00',
      });
    });

    expect(mutateAsync).toHaveBeenCalledWith({
      date: '2026-07-15',
      totalValue: 200,
      startTime: '06:00',
      endTime: '14:00',
    });
    expect(onSaved).toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toBeNull();
  });

  it('routes an implausible value through the confirmation dialog instead of saving immediately', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({ data: makeMonthResponse([]) } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    const suspiciousData = {
      date: '2026-07-15',
      totalValue: 4000,
      startTime: '06:00',
      endTime: '14:00',
    };

    await act(async () => {
      await result.current.onValid(suspiciousData);
    });

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toEqual(suspiciousData);
  });

  it('confirming the suspicious value saves it', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({ data: makeMonthResponse([]) } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    const suspiciousData = {
      date: '2026-07-15',
      totalValue: 4000,
      startTime: '06:00',
      endTime: '14:00',
    };

    await act(async () => {
      await result.current.onValid(suspiciousData);
    });
    await act(async () => {
      await result.current.handleConfirmSuspiciousValue();
    });

    expect(mutateAsync).toHaveBeenCalledWith(suspiciousData);
    expect(onSaved).toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toBeNull();
  });

  it('cancelling clears the pending value without saving', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(entryApi.useMonthQuery).mockReturnValue({ data: makeMonthResponse([]) } as any);
    vi.mocked(entryApi.useUpsertEntryMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useEntryForm('2026-07-15', onSaved), { wrapper });

    await act(async () => {
      await result.current.onValid({
        date: '2026-07-15',
        totalValue: 4000,
        startTime: '06:00',
        endTime: '14:00',
      });
    });
    act(() => {
      result.current.handleCancelSuspiciousValue();
    });

    expect(mutateAsync).not.toHaveBeenCalled();
    expect(result.current.pendingConfirmValue).toBeNull();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npx vitest run features/entry-form/model/useEntryForm.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Create `useEntryForm.ts`**

Create `client/features/entry-form/model/useEntryForm.ts`:

```ts
import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  useMonthQuery,
  useUpsertEntryMutation,
  IMPLAUSIBLE_DAILY_POINTS,
} from '@/entities/entry';
import { createEntryFormSchema, type EntryFormInput, type EntryFormOutput } from './schema';
import { sumPriorDaysTotal, computeCounterDiff } from './counterDiff';

interface UseEntryFormResult {
  date: string;
  calendarOpen: boolean;
  setCalendarOpen: (open: boolean) => void;
  handleDateSelect: (selected: Date) => void;
  handleFutureDateClick: () => void;
  counterValue: string;
  handleCounterValueChange: (raw: string) => void;
  form: UseFormReturn<EntryFormInput, unknown, EntryFormOutput>;
  onValid: (data: EntryFormOutput) => Promise<void>;
  pendingConfirmValue: EntryFormOutput | null;
  handleCancelSuspiciousValue: () => void;
  handleConfirmSuspiciousValue: () => Promise<void>;
}

export function useEntryForm(initialDate: string, onSaved: () => void): UseEntryFormResult {
  const t = useTranslations('log');
  const tv = useTranslations('validation');
  const [date, setDate] = useState(initialDate);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [counterValue, setCounterValue] = useState('');
  const [pendingConfirmValue, setPendingConfirmValue] = useState<EntryFormOutput | null>(null);

  const schema = createEntryFormSchema(tv);

  const form = useForm<EntryFormInput, unknown, EntryFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: {
      date,
      totalValue: '' as unknown as undefined,
      startTime: '',
      endTime: '',
    },
  });

  const monthQuery = useMonthQuery(date.slice(0, 7));
  const hasPrefilledOnce = useRef(false);

  // Prefill the form once the month's data has loaded for the selected date.
  // If the user picks a different date afterward and that date already has a
  // saved entry, load it (they're now editing that day). If it doesn't, leave
  // whatever they've already typed alone — a wrong initial date pick shouldn't
  // wipe out values entered before the correction.
  useEffect(() => {
    if (!monthQuery.data) return;
    const existing = monthQuery.data.days.find((day) => day.date === date);
    if (existing) {
      setCounterValue('');
      form.reset({
        date,
        totalValue: String(existing.totalValue) as unknown as undefined,
        startTime: existing.startTime ?? '',
        endTime: existing.endTime ?? '',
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

  // Recomputes whenever the raw counter value, the date, or the month's
  // loaded days change — not just on keystroke. EntryDialog remounts
  // EntryForm fresh on every open, so `monthQuery.data` is frequently still
  // loading when the user starts typing; a one-shot calculation in the
  // onChange handler would silently use an empty prior-days total (0) and
  // save the raw scanner reading instead of the diff.
  useEffect(() => {
    if (!monthQuery.data) return;
    if (counterValue === '') return;
    const parsed = Number(counterValue);
    if (Number.isNaN(parsed)) return;
    const priorDaysTotal = sumPriorDaysTotal(monthQuery.data.days, date);
    const diff = computeCounterDiff(parsed, priorDaysTotal);
    form.setValue('totalValue', String(diff));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counterValue, date, monthQuery.data]);

  function handleCounterValueChange(raw: string) {
    setCounterValue(raw);
  }

  function handleDateSelect(selected: Date) {
    const year = selected.getFullYear();
    const month = String(selected.getMonth() + 1).padStart(2, '0');
    const day = String(selected.getDate()).padStart(2, '0');
    setDate(`${year}-${month}-${day}`);
    setCalendarOpen(false);
  }

  function handleFutureDateClick() {
    toast.error(t('futureDateError'));
  }

  const upsertEntryMutation = useUpsertEntryMutation();

  async function performSave(data: EntryFormOutput) {
    const dto = {
      date,
      totalValue: data.totalValue,
      startTime: data.startTime,
      endTime: data.endTime,
    };

    // Optimistic toast
    toast.success(t('saveSuccess'));

    try {
      await upsertEntryMutation.mutateAsync(dto);
      onSaved();
    } catch {
      toast.error(t('saveError'));
    }
  }

  async function onValid(data: EntryFormOutput) {
    if (data.totalValue > IMPLAUSIBLE_DAILY_POINTS) {
      setPendingConfirmValue(data);
      return;
    }

    await performSave(data);
  }

  function handleCancelSuspiciousValue() {
    setPendingConfirmValue(null);
  }

  async function handleConfirmSuspiciousValue() {
    if (!pendingConfirmValue) return;
    const data = pendingConfirmValue;
    setPendingConfirmValue(null);
    await performSave(data);
  }

  return {
    date,
    calendarOpen,
    setCalendarOpen,
    handleDateSelect,
    handleFutureDateClick,
    counterValue,
    handleCounterValueChange,
    form,
    onValid,
    pendingConfirmValue,
    handleCancelSuspiciousValue,
    handleConfirmSuspiciousValue,
  };
}
```

- [ ] **Step 4: Run it to verify it passes**

Run: `npx vitest run features/entry-form/model/useEntryForm.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Rewrite `EntryForm.tsx` to use the hook**

Replace the full contents of `client/features/entry-form/ui/EntryForm.tsx` with:

```tsx
'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Calendar } from '@/shared/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { dateStrToTs, formatFullDate, formatNumber } from '@/shared/lib/format';
import type { ProductivityMeasure } from '@/entities/settings';
import type { AppLocale } from '@/i18n/routing';
import {
  DATE_PICKER_LOCALES,
  START_TIME_PLACEHOLDER,
  END_TIME_PLACEHOLDER,
} from '../model/constants';
import { formatTimeInput } from '../model/formatTimeInput';
import { useEntryForm } from '../model/useEntryForm';

interface Props {
  initialDate: string;
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

function isFutureDate(day: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return day.getTime() > today.getTime();
}

export function EntryForm({ initialDate, productivityMeasure, onSaved }: Props) {
  const t = useTranslations('log');
  const tCommon = useTranslations('common');
  const locale = useLocale();

  const {
    date,
    calendarOpen,
    setCalendarOpen,
    handleDateSelect,
    handleFutureDateClick,
    counterValue,
    handleCounterValueChange,
    form,
    onValid,
    pendingConfirmValue,
    handleCancelSuspiciousValue,
    handleConfirmSuspiciousValue,
  } = useEntryForm(initialDate, onSaved);

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:gap-4" onSubmit={form.handleSubmit(onValid)}>
        <div className="space-y-1">
          <Label htmlFor="date">{t('date')}</Label>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                id="date"
                type="button"
                variant="outline"
                className="w-full justify-start text-left font-normal"
              >
                <CalendarIcon className="h-4 w-4" />
                {formatFullDate(date, locale)}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                selected={new Date(dateStrToTs(date))}
                onSelect={handleDateSelect}
                locale={DATE_PICKER_LOCALES[locale as AppLocale]}
                disabled={isFutureDate}
                onDisabledSelect={handleFutureDateClick}
              />
            </PopoverContent>
          </Popover>
        </div>

        {productivityMeasure === 'points' && (
          <div className="space-y-1">
            <Label htmlFor="counterValue">{t('counterValue')}</Label>
            <Input
              id="counterValue"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={counterValue}
              onChange={(e) => handleCounterValueChange(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">{t('counterValueHint')}</p>
          </div>
        )}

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
          name="startTime"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('startTime')}</FormLabel>
              <FormControl>
                <Input
                  id="startTime"
                  type="text"
                  inputMode="numeric"
                  placeholder={START_TIME_PLACEHOLDER}
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
                />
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
                <Input
                  id="endTime"
                  type="text"
                  inputMode="numeric"
                  placeholder={END_TIME_PLACEHOLDER}
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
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

      <Dialog
        open={pendingConfirmValue !== null}
        onOpenChange={(open) => !open && handleCancelSuspiciousValue()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('suspiciousPointsConfirmTitle')}</DialogTitle>
            <DialogDescription>
              {pendingConfirmValue &&
                t('suspiciousPointsConfirmDescription', {
                  value: formatNumber(pendingConfirmValue.totalValue),
                })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancelSuspiciousValue}>
              {tCommon('no')}
            </Button>
            <Button onClick={handleConfirmSuspiciousValue}>{tCommon('yes')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Form>
  );
}
```

- [ ] **Step 6: Type-check, lint, run the full suite**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/entry-form`
Expected: no output.

Run: `npx vitest run`
Expected: all tests pass (previous total + 6 new `useEntryForm` tests).

- [ ] **Step 7: Manual check**

Run: `npm run dev`. Open the dashboard, click "Додати запис":
- Pick a date that already has an entry — form prefills.
- Type a counter/scanner value for a fresh date — `totalValue` still auto-computes the diff.
- Enter a totalValue above 3500 and submit — confirmation dialog still appears; confirming saves, cancelling doesn't.

- [ ] **Step 8: Commit**

```bash
git add client/features/entry-form/model/useEntryForm.ts client/features/entry-form/model/useEntryForm.test.ts client/features/entry-form/ui/EntryForm.tsx
git commit -m "refactor(client): extract useEntryForm hook out of EntryForm.tsx"
```

---

### Task 3: Split the JSX into `EntryDateField` and `SuspiciousValueDialog`

**Files:**
- Create: `client/features/entry-form/ui/EntryDateField.tsx`
- Create: `client/features/entry-form/ui/SuspiciousValueDialog.tsx`
- Modify: `client/features/entry-form/ui/EntryForm.tsx`

**Interfaces:**
- Consumes: `useEntryForm`'s return value (from Task 2, unchanged), `DATE_PICKER_LOCALES` (existing, `../model/constants`), `dateStrToTs`/`formatFullDate`/`formatNumber` (existing, `@/shared/lib/format`), `EntryFormOutput` (existing, `../model/schema`).
- Produces:
  - `EntryDateField` — `export function EntryDateField({ date, open, onOpenChange, onDateSelect, onDisabledSelect }: { date: string; open: boolean; onOpenChange: (open: boolean) => void; onDateSelect: (selected: Date) => void; onDisabledSelect: () => void })`.
  - `SuspiciousValueDialog` — `export function SuspiciousValueDialog({ value, onCancel, onConfirm }: { value: EntryFormOutput | null; onCancel: () => void; onConfirm: () => void })`.

- [ ] **Step 1: Create `EntryDateField.tsx`**

Create `client/features/entry-form/ui/EntryDateField.tsx`:

```tsx
'use client';

import { useLocale, useTranslations } from 'next-intl';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import { Calendar } from '@/shared/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover';
import { dateStrToTs, formatFullDate } from '@/shared/lib/format';
import type { AppLocale } from '@/i18n/routing';
import { DATE_PICKER_LOCALES } from '../model/constants';

interface Props {
  date: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDateSelect: (selected: Date) => void;
  onDisabledSelect: () => void;
}

function isFutureDate(day: Date): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return day.getTime() > today.getTime();
}

export function EntryDateField({ date, open, onOpenChange, onDateSelect, onDisabledSelect }: Props) {
  const t = useTranslations('log');
  const locale = useLocale();

  return (
    <div className="space-y-1">
      <Label htmlFor="date">{t('date')}</Label>
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <Button
            id="date"
            type="button"
            variant="outline"
            className="w-full justify-start text-left font-normal"
          >
            <CalendarIcon className="h-4 w-4" />
            {formatFullDate(date, locale)}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            selected={new Date(dateStrToTs(date))}
            onSelect={onDateSelect}
            locale={DATE_PICKER_LOCALES[locale as AppLocale]}
            disabled={isFutureDate}
            onDisabledSelect={onDisabledSelect}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
```

- [ ] **Step 2: Create `SuspiciousValueDialog.tsx`**

Create `client/features/entry-form/ui/SuspiciousValueDialog.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { formatNumber } from '@/shared/lib/format';
import type { EntryFormOutput } from '../model/schema';

interface Props {
  value: EntryFormOutput | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function SuspiciousValueDialog({ value, onCancel, onConfirm }: Props) {
  const t = useTranslations('log');
  const tCommon = useTranslations('common');

  return (
    <Dialog open={value !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('suspiciousPointsConfirmTitle')}</DialogTitle>
          <DialogDescription>
            {value &&
              t('suspiciousPointsConfirmDescription', {
                value: formatNumber(value.totalValue),
              })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {tCommon('no')}
          </Button>
          <Button onClick={onConfirm}>{tCommon('yes')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 3: Shrink `EntryForm.tsx` to use both**

Replace the full contents of `client/features/entry-form/ui/EntryForm.tsx` with:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { Button } from '@/shared/ui/button';
import type { ProductivityMeasure } from '@/entities/settings';
import { START_TIME_PLACEHOLDER, END_TIME_PLACEHOLDER } from '../model/constants';
import { formatTimeInput } from '../model/formatTimeInput';
import { useEntryForm } from '../model/useEntryForm';
import { EntryDateField } from './EntryDateField';
import { SuspiciousValueDialog } from './SuspiciousValueDialog';

interface Props {
  initialDate: string;
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

export function EntryForm({ initialDate, productivityMeasure, onSaved }: Props) {
  const t = useTranslations('log');

  const {
    date,
    calendarOpen,
    setCalendarOpen,
    handleDateSelect,
    handleFutureDateClick,
    counterValue,
    handleCounterValueChange,
    form,
    onValid,
    pendingConfirmValue,
    handleCancelSuspiciousValue,
    handleConfirmSuspiciousValue,
  } = useEntryForm(initialDate, onSaved);

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:gap-4" onSubmit={form.handleSubmit(onValid)}>
        <EntryDateField
          date={date}
          open={calendarOpen}
          onOpenChange={setCalendarOpen}
          onDateSelect={handleDateSelect}
          onDisabledSelect={handleFutureDateClick}
        />

        {productivityMeasure === 'points' && (
          <div className="space-y-1">
            <Label htmlFor="counterValue">{t('counterValue')}</Label>
            <Input
              id="counterValue"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={counterValue}
              onChange={(e) => handleCounterValueChange(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">{t('counterValueHint')}</p>
          </div>
        )}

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
          name="startTime"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('startTime')}</FormLabel>
              <FormControl>
                <Input
                  id="startTime"
                  type="text"
                  inputMode="numeric"
                  placeholder={START_TIME_PLACEHOLDER}
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
                />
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
                <Input
                  id="endTime"
                  type="text"
                  inputMode="numeric"
                  placeholder={END_TIME_PLACEHOLDER}
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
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

      <SuspiciousValueDialog
        value={pendingConfirmValue}
        onCancel={handleCancelSuspiciousValue}
        onConfirm={handleConfirmSuspiciousValue}
      />
    </Form>
  );
}
```

- [ ] **Step 4: Type-check, lint, run the full suite**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/entry-form`
Expected: no output.

Run: `npx vitest run`
Expected: all tests still pass, same total as after Task 2 (this task only moves JSX, no logic or test changes).

- [ ] **Step 5: Manual check**

Run: `npm run dev`. Repeat the Task 2 manual check (prefill, diff auto-compute, suspicious-value confirm/cancel) — confirm nothing changed visually or behaviorally.

- [ ] **Step 6: Commit**

```bash
git add client/features/entry-form/ui/EntryDateField.tsx client/features/entry-form/ui/SuspiciousValueDialog.tsx client/features/entry-form/ui/EntryForm.tsx
git commit -m "refactor(client): split EntryForm JSX into EntryDateField and SuspiciousValueDialog"
```
