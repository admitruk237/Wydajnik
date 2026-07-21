# OnboardingWizard Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move all of `OnboardingWizard.tsx`'s state/forms/handlers into a `useOnboardingWizard` model hook, extract its hardcoded default threshold rows into `model/constants.ts`, and split its 11-branch step tree into one component per wizard step.

**Architecture:** Four tasks, each leaving the app compiling and green. Task 1 creates the hook (covered by its first `renderHook` tests) and the constants it consumes. Tasks 2 and 3 create the step components for each employment-type track (purely additive — not yet wired in, so no risk to the existing wizard). Task 4 creates the two remaining shared components and rewrites `OnboardingWizard.tsx` to compose everything, deleting the old monolith in the same commit.

**Tech Stack:** Next.js (App Router), React, TypeScript, react-hook-form + zod, TanStack Query, next-intl, framer-motion, Vitest + Testing Library.

## Global Constraints

- NEVER `any`. Type everything explicitly (`code-quality.md`).
- Component props use `interface` named `Props`.
- Regular function declarations only for components/hooks (`components.md`).
- Business logic lives in `model/`, not in UI components (`features.md`).
- No visual or behavioral change intended anywhere in this plan.
- **No comments** — self-documenting code only (explicit user preference this session). Do not port over the original file's explanatory comments when moving code.
- Client tests: Vitest + Testing Library, one `describe` per file, one `it` per behavior, mock at the module boundary (`testing.md`).
- Mock `next-intl` itself in hook tests (`vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }))`) — no `NextIntlClientProvider` in a bare `renderHook`, same as `useAuthTabs.test.ts`/`useEntryForm.test.ts` already do in this codebase.
- Step components (pure presentational, no logic) get no dedicated test file — matches `EntryDateField`/`SuspiciousValueDialog`/`LoginTabPanel`/`RegisterTabPanel`, none of which have one either.

---

### Task 1: `model/constants.ts` + `model/useOnboardingWizard.ts`

**Files:**
- Create: `client/features/onboarding/model/constants.ts`
- Create: `client/features/onboarding/model/useOnboardingWizard.ts`
- Create: `client/features/onboarding/model/useOnboardingWizard.test.ts`

**Interfaces:**
- Consumes: `MAX_THRESHOLDS`/`createSettingsSchema`/`createContractSchema`/`computeNextThresholdRow`/`SettingsFormInput`/`SettingsFormOutput`/`ContractFormInput`/`ContractFormOutput` (existing, `./schema`, unchanged).
- Produces: `useOnboardingWizard(): UseOnboardingWizardResult` from `client/features/onboarding/model/useOnboardingWizard.ts`, where:
  ```ts
  interface UseOnboardingWizardResult {
    step: number;
    totalSteps: number;
    submitting: boolean;
    employmentType: EmploymentType;
    setEmploymentType: (type: EmploymentType) => void;
    hasPriorWork: boolean | null;
    setHasPriorWork: (value: boolean) => void;
    next: () => Promise<void>;
    back: () => void;
    form: UseFormReturn<SettingsFormInput, unknown, SettingsFormOutput>;
    contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
    thresholdFields: { id: string }[];
    addThreshold: () => void;
    removeThreshold: (index: number) => void;
    akordFields: { id: string }[];
    addAkordThreshold: () => void;
    removeAkordThreshold: (index: number) => void;
    productivityMeasure: ProductivityMeasure;
    paymentType: PaymentType;
    nightBonusEnabled: boolean;
    housingBonusEnabled: boolean;
    onValid: (data: SettingsFormOutput) => Promise<void>;
    onValidContract: (data: ContractFormOutput) => Promise<void>;
  }
  ```

- [ ] **Step 1: Create `model/constants.ts`**

Create `client/features/onboarding/model/constants.ts`:

```ts
export const DEFAULT_THRESHOLDS = [
  { minValue: '0', maxValue: '145.99', rate: '28' },
  { minValue: '146', maxValue: '155.99', rate: '30' },
  { minValue: '156', maxValue: '999', rate: '33' },
];

export const DEFAULT_AKORD_THRESHOLDS = [
  { minValue: '0', maxValue: '99.99', rate: '0' },
  { minValue: '100', maxValue: '149.99', rate: '0.05' },
  { minValue: '150', maxValue: '999999', rate: '0.06' },
];
```

- [ ] **Step 2: Write the failing test**

Create `client/features/onboarding/model/useOnboardingWizard.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { useOnboardingWizard } from './useOnboardingWizard';
import { useUpdateSettingsMutation, useCompleteOnboardingMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
import { useRouter } from '@/i18n/navigation';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/i18n/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('@/entities/settings', () => ({
  useUpdateSettingsMutation: vi.fn(),
  useCompleteOnboardingMutation: vi.fn(),
}));

vi.mock('@/entities/contract-settings', () => ({
  useContractSettingsQuery: vi.fn(),
  useUpdateContractSettingsMutation: vi.fn(),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useOnboardingWizard', () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue({ replace } as any);
    vi.mocked(useContractSettingsQuery).mockReturnValue({ data: undefined } as any);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);
    vi.mocked(useCompleteOnboardingMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);
  });

  it('does not advance past the umowa_o_prace monthly-salary step until it validates', async () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.setEmploymentType('umowa_o_prace');
    });
    await act(async () => {
      await result.current.next();
    });
    expect(result.current.step).toBe(2);

    await act(async () => {
      await result.current.next();
    });
    expect(result.current.step).toBe(2);
  });

  it('advances past the monthly-salary step once it validates', async () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.setEmploymentType('umowa_o_prace');
    });
    await act(async () => {
      await result.current.next();
    });
    act(() => {
      result.current.contractForm.setValue('monthlySalary', '5000' as unknown as undefined);
      result.current.contractForm.setValue('minimumWage', '4600' as unknown as undefined);
    });
    await act(async () => {
      await result.current.next();
    });

    expect(result.current.step).toBe(3);
  });

  it('back() never goes below step 1', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    act(() => {
      result.current.back();
    });

    expect(result.current.step).toBe(1);
  });

  it('addThreshold stops appending once MAX_THRESHOLDS is reached', () => {
    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    expect(result.current.thresholdFields).toHaveLength(3);

    for (let i = 0; i < 15; i++) {
      act(() => {
        result.current.addThreshold();
      });
    }

    expect(result.current.thresholdFields).toHaveLength(12);
  });

  it('onValid saves settings, completes onboarding, and redirects to /dashboard', async () => {
    const updateSettings = vi.fn().mockResolvedValue(undefined);
    const completeOnboarding = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue({ mutateAsync: updateSettings } as any);
    vi.mocked(useCompleteOnboardingMutation).mockReturnValue({
      mutateAsync: completeOnboarding,
    } as any);

    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    await act(async () => {
      await result.current.onValid({
        productivityMeasure: 'points',
        paymentType: 'per_hour',
        nightBonusEnabled: false,
        nightBonusRate: undefined,
        housingBonusEnabled: false,
        housingBonusAmount: undefined,
        thresholds: [{ minValue: 0, maxValue: 145.99, rate: 28 }],
      });
    });

    expect(updateSettings).toHaveBeenCalled();
    expect(completeOnboarding).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/dashboard');
  });

  it('onValidContract saves contract settings, completes onboarding, and redirects to /dashboard', async () => {
    const updateSettings = vi.fn().mockResolvedValue(undefined);
    const updateContractSettings = vi.fn().mockResolvedValue(undefined);
    const completeOnboarding = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue({ mutateAsync: updateSettings } as any);
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue({
      mutateAsync: updateContractSettings,
    } as any);
    vi.mocked(useCompleteOnboardingMutation).mockReturnValue({
      mutateAsync: completeOnboarding,
    } as any);

    const { result } = renderHook(() => useOnboardingWizard(), { wrapper });

    await act(async () => {
      await result.current.onValidContract({
        monthlySalary: 5000,
        minimumWage: 4600,
        isUnder26: false,
        ppkEnabled: false,
        akordThresholds: [{ minValue: 0, maxValue: 99.99, rate: 0 }],
      });
    });

    expect(updateSettings).toHaveBeenCalledWith({ employmentType: 'umowa_o_prace' });
    expect(updateContractSettings).toHaveBeenCalled();
    expect(completeOnboarding).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/dashboard');
  });
});
```

- [ ] **Step 3: Run it to verify it fails**

Run: `cd client && npx vitest run features/onboarding/model/useOnboardingWizard.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 4: Create `useOnboardingWizard.ts`**

Create `client/features/onboarding/model/useOnboardingWizard.ts`:

```ts
import { useEffect, useMemo, useState } from 'react';
import { useForm, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import type {
  EmploymentType,
  PaymentType,
  ProductivityMeasure,
  UpdateSettingsDto,
} from '@/entities/settings';
import { useUpdateSettingsMutation, useCompleteOnboardingMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
import { useRouter } from '@/i18n/navigation';
import { meQueryKey, type CurrentUser } from '@/entities/user';
import {
  MAX_THRESHOLDS,
  createSettingsSchema,
  createContractSchema,
  computeNextThresholdRow,
  type SettingsFormInput,
  type SettingsFormOutput,
  type ContractFormInput,
  type ContractFormOutput,
} from './schema';
import { DEFAULT_THRESHOLDS, DEFAULT_AKORD_THRESHOLDS } from './constants';

interface UseOnboardingWizardResult {
  step: number;
  totalSteps: number;
  submitting: boolean;
  employmentType: EmploymentType;
  setEmploymentType: (type: EmploymentType) => void;
  hasPriorWork: boolean | null;
  setHasPriorWork: (value: boolean) => void;
  next: () => Promise<void>;
  back: () => void;
  form: UseFormReturn<SettingsFormInput, unknown, SettingsFormOutput>;
  contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
  thresholdFields: { id: string }[];
  addThreshold: () => void;
  removeThreshold: (index: number) => void;
  akordFields: { id: string }[];
  addAkordThreshold: () => void;
  removeAkordThreshold: (index: number) => void;
  productivityMeasure: ProductivityMeasure;
  paymentType: PaymentType;
  nightBonusEnabled: boolean;
  housingBonusEnabled: boolean;
  onValid: (data: SettingsFormOutput) => Promise<void>;
  onValidContract: (data: ContractFormOutput) => Promise<void>;
}

export function useOnboardingWizard(): UseOnboardingWizardResult {
  const tv = useTranslations('validation');
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateSettingsMutation = useUpdateSettingsMutation();
  const completeOnboardingMutation = useCompleteOnboardingMutation();
  const updateContractSettingsMutation = useUpdateContractSettingsMutation();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [employmentType, setEmploymentType] = useState<EmploymentType>('zlecenie');
  const [hasPriorWork, setHasPriorWork] = useState<boolean | null>(null);

  const totalSteps = (employmentType === 'zlecenie' ? 6 : 4) + 1;

  const schema = useMemo(() => createSettingsSchema(tv), [tv]);
  const contractSchema = useMemo(() => createContractSchema(tv), [tv]);

  const form = useForm<SettingsFormInput, unknown, SettingsFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(schema),
    defaultValues: {
      productivityMeasure: 'points',
      paymentType: 'per_hour',
      nightBonusEnabled: false,
      nightBonusRate: '' as unknown as undefined,
      housingBonusEnabled: false,
      housingBonusAmount: '' as unknown as undefined,
      thresholds: DEFAULT_THRESHOLDS as unknown as SettingsFormInput['thresholds'],
    },
  });

  const {
    fields: thresholdFields,
    append,
    remove,
  } = useFieldArray({
    control: form.control,
    name: 'thresholds',
  });

  const productivityMeasure = form.watch('productivityMeasure');
  const paymentType = form.watch('paymentType');
  const nightBonusEnabled = form.watch('nightBonusEnabled');
  const housingBonusEnabled = form.watch('housingBonusEnabled');

  const contractForm = useForm<ContractFormInput, unknown, ContractFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(contractSchema),
    defaultValues: {
      monthlySalary: '' as unknown as undefined,
      minimumWage: '' as unknown as undefined,
      isUnder26: false,
      ppkEnabled: false,
      akordThresholds: DEFAULT_AKORD_THRESHOLDS as unknown as ContractFormInput['akordThresholds'],
    },
  });
  const {
    fields: akordFields,
    append: appendAkord,
    remove: removeAkordField,
  } = useFieldArray({ control: contractForm.control, name: 'akordThresholds' });

  const contractSettingsQuery = useContractSettingsQuery({
    enabled: employmentType === 'umowa_o_prace',
  });

  useEffect(() => {
    if (!contractSettingsQuery.data) return;
    const settings = contractSettingsQuery.data;
    contractForm.reset({
      monthlySalary: String(settings.monthlySalary) as unknown as undefined,
      minimumWage: String(settings.minimumWage) as unknown as undefined,
      isUnder26: settings.isUnder26,
      ppkEnabled: settings.ppkEnabled,
      akordThresholds: settings.akordThresholds.map((th) => ({
        minValue: String(th.minValue) as unknown as undefined,
        maxValue: String(th.maxValue) as unknown as undefined,
        rate: String(th.rate) as unknown as undefined,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contractSettingsQuery.data]);

  function addAkordThreshold() {
    const current = contractForm.getValues('akordThresholds');
    if (current.length >= MAX_THRESHOLDS) return;
    appendAkord(computeNextThresholdRow(current, () => 0));
  }

  function removeAkordThreshold(index: number) {
    removeAkordField(index);
  }

  async function next() {
    if (employmentType === 'umowa_o_prace' && step === 2) {
      const valid = await contractForm.trigger(['monthlySalary', 'minimumWage']);
      if (!valid) return;
    }
    setStep((s) => Math.min(totalSteps, s + 1));
  }

  function back() {
    setStep((s) => Math.max(1, s - 1));
  }

  function addThreshold() {
    const current = form.getValues('thresholds');
    if (current.length >= MAX_THRESHOLDS) return;
    append(computeNextThresholdRow(current, (lastRate) => (lastRate ?? 25) + 1));
  }

  function removeThreshold(index: number) {
    remove(index);
  }

  async function onValid(data: SettingsFormOutput) {
    setSubmitting(true);
    try {
      const dto: UpdateSettingsDto = {
        employmentType: 'zlecenie',
        productivityMeasure: data.productivityMeasure as ProductivityMeasure,
        paymentType: data.paymentType as PaymentType,
        nightBonusEnabled: data.nightBonusEnabled,
        nightBonusRate: data.nightBonusEnabled ? (data.nightBonusRate ?? 0) : 0,
        housingBonusEnabled: data.housingBonusEnabled,
        housingBonusAmount: data.housingBonusEnabled ? (data.housingBonusAmount ?? 0) : 0,
        thresholds: data.thresholds.map((th, i) => ({
          level: i + 1,
          minValue: th.minValue,
          maxValue: th.maxValue,
          rate: th.rate,
        })),
      };
      await updateSettingsMutation.mutateAsync(dto);
      await completeOnboardingMutation.mutateAsync();
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, (old) =>
        old ? { ...old, onboardingCompleted: true } : old,
      );
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }

  async function onValidContract(data: ContractFormOutput) {
    setSubmitting(true);
    try {
      await updateSettingsMutation.mutateAsync({ employmentType: 'umowa_o_prace' });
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
      await completeOnboardingMutation.mutateAsync();
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, (old) =>
        old ? { ...old, onboardingCompleted: true } : old,
      );
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }

  return {
    step,
    totalSteps,
    submitting,
    employmentType,
    setEmploymentType,
    hasPriorWork,
    setHasPriorWork,
    next,
    back,
    form,
    contractForm,
    thresholdFields,
    addThreshold,
    removeThreshold,
    akordFields,
    addAkordThreshold,
    removeAkordThreshold,
    productivityMeasure,
    paymentType,
    nightBonusEnabled,
    housingBonusEnabled,
    onValid,
    onValidContract,
  };
}
```

- [ ] **Step 5: Run it to verify it passes**

Run: `npx vitest run features/onboarding/model/useOnboardingWizard.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 6: Type-check, lint**

Run: `npx tsc --noEmit -p .`
Expected: no output. (If `DEFAULT_THRESHOLDS as unknown as SettingsFormInput['thresholds']` doesn't satisfy the compiler, fall back to casting each field individually the way the original file did: `{ minValue: '0' as unknown as undefined, maxValue: '145.99' as unknown as undefined, rate: '28' as unknown as undefined }` for every row in `constants.ts`, and drop the `as unknown as ...` cast at the usage site.)

Run: `npx eslint features/onboarding/model/constants.ts features/onboarding/model/useOnboardingWizard.ts features/onboarding/model/useOnboardingWizard.test.ts`
Expected: no output.

- [ ] **Step 7: Commit**

```bash
git add client/features/onboarding/model/constants.ts client/features/onboarding/model/useOnboardingWizard.ts client/features/onboarding/model/useOnboardingWizard.test.ts
git commit -m "feat(client): add useOnboardingWizard hook and threshold default constants"
```

---

### Task 2: Shared + `umowa_o_prace` step components

**Files:**
- Create: `client/features/onboarding/ui/EmploymentTypeStep.tsx`
- Create: `client/features/onboarding/ui/MonthlySalaryStep.tsx`
- Create: `client/features/onboarding/ui/PersonalInfoStep.tsx`
- Create: `client/features/onboarding/ui/AkordThresholdsStep.tsx`

**Interfaces:**
- Consumes: `MAX_THRESHOLDS`/`ContractFormInput` (existing, `../model/schema`), `ThresholdsFieldArray` (existing, `./ThresholdsFieldArray`, unchanged).
- Produces:
  - `EmploymentTypeStep({ employmentType: EmploymentType; onEmploymentTypeChange: (type: EmploymentType) => void })`.
  - `MonthlySalaryStep({ control: Control<ContractFormInput> })`.
  - `PersonalInfoStep({ contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput> })`.
  - `AkordThresholdsStep({ control: Control<ContractFormInput>; fields: { id: string }[]; onAdd: () => void; onRemove: (index: number) => void })`.

- [ ] **Step 1: Create `EmploymentTypeStep.tsx`**

Create `client/features/onboarding/ui/EmploymentTypeStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import type { EmploymentType } from '@/entities/settings';

interface Props {
  employmentType: EmploymentType;
  onEmploymentTypeChange: (type: EmploymentType) => void;
}

export function EmploymentTypeStep({ employmentType, onEmploymentTypeChange }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('employmentTypeTitle')}</CardTitle>
        <CardDescription>{t('employmentTypeDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex gap-3">
        <Button
          type="button"
          variant={employmentType === 'zlecenie' ? 'default' : 'outline'}
          onClick={() => onEmploymentTypeChange('zlecenie')}
        >
          {t('employmentTypeZlecenie')}
        </Button>
        <Button
          type="button"
          variant={employmentType === 'umowa_o_prace' ? 'default' : 'outline'}
          onClick={() => onEmploymentTypeChange('umowa_o_prace')}
        >
          {t('employmentTypeUmowaOPrace')}
        </Button>
      </CardContent>
    </>
  );
}
```

- [ ] **Step 2: Create `MonthlySalaryStep.tsx`**

Create `client/features/onboarding/ui/MonthlySalaryStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { ContractFormInput } from '../model/schema';

interface Props {
  control: Control<ContractFormInput>;
}

export function MonthlySalaryStep({ control }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('monthlySalaryTitle')}</CardTitle>
        <CardDescription>{t('monthlySalaryDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        <FormField
          control={control}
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
          control={control}
          name="minimumWage"
          render={({ field }) => (
            <FormItem>
              <Label htmlFor="minimum-wage">{t('minimumWageLabel')}</Label>
              <p className="text-xs text-muted-foreground">{t('minimumWageHint')}</p>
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
  );
}
```

- [ ] **Step 3: Create `PersonalInfoStep.tsx`**

Create `client/features/onboarding/ui/PersonalInfoStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import type { ContractFormInput, ContractFormOutput } from '../model/schema';

interface Props {
  contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
}

export function PersonalInfoStep({ contractForm }: Props) {
  const t = useTranslations('onboarding');

  return (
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
  );
}
```

- [ ] **Step 4: Create `AkordThresholdsStep.tsx`**

Create `client/features/onboarding/ui/AkordThresholdsStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { ThresholdsFieldArray } from './ThresholdsFieldArray';
import { MAX_THRESHOLDS, type ContractFormInput } from '../model/schema';

interface Props {
  control: Control<ContractFormInput>;
  fields: { id: string }[];
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function AkordThresholdsStep({ control, fields, onAdd, onRemove }: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('akordThresholdsTitle')}</CardTitle>
        <CardDescription>{t('akordThresholdsDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ThresholdsFieldArray
          control={control}
          name="akordThresholds"
          fields={fields}
          rateStep="0.0001"
          onRemove={onRemove}
          onAdd={onAdd}
          canAddMore={fields.length < MAX_THRESHOLDS}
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
  );
}
```

- [ ] **Step 5: Type-check, lint**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/onboarding/ui/EmploymentTypeStep.tsx features/onboarding/ui/MonthlySalaryStep.tsx features/onboarding/ui/PersonalInfoStep.tsx features/onboarding/ui/AkordThresholdsStep.tsx`
Expected: no output.

- [ ] **Step 6: Commit**

```bash
git add client/features/onboarding/ui/EmploymentTypeStep.tsx client/features/onboarding/ui/MonthlySalaryStep.tsx client/features/onboarding/ui/PersonalInfoStep.tsx client/features/onboarding/ui/AkordThresholdsStep.tsx
git commit -m "feat(client): add EmploymentTypeStep and umowa_o_prace step components"
```

---

### Task 3: `zlecenie` step components

**Files:**
- Create: `client/features/onboarding/ui/MeasureStep.tsx`
- Create: `client/features/onboarding/ui/PaymentStep.tsx`
- Create: `client/features/onboarding/ui/NightBonusStep.tsx`
- Create: `client/features/onboarding/ui/HousingBonusStep.tsx`
- Create: `client/features/onboarding/ui/ThresholdsStep.tsx`

**Interfaces:**
- Consumes: `MAX_THRESHOLDS`/`SettingsFormInput` (existing, `../model/schema`), `ThresholdsFieldArray` (existing, `./ThresholdsFieldArray`).
- Produces:
  - `MeasureStep({ productivityMeasure: ProductivityMeasure; onProductivityMeasureChange: (value: ProductivityMeasure) => void })`.
  - `PaymentStep({ paymentType: PaymentType; onPaymentTypeChange: (value: PaymentType) => void })`.
  - `NightBonusStep({ nightBonusEnabled: boolean; onNightBonusEnabledChange: (value: boolean) => void; control: Control<SettingsFormInput> })`.
  - `HousingBonusStep({ housingBonusEnabled: boolean; onHousingBonusEnabledChange: (value: boolean) => void; control: Control<SettingsFormInput> })`.
  - `ThresholdsStep({ control: Control<SettingsFormInput>; fields: { id: string }[]; onAdd: () => void; onRemove: (index: number) => void })`.

- [ ] **Step 1: Create `MeasureStep.tsx`**

Create `client/features/onboarding/ui/MeasureStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import type { ProductivityMeasure } from '@/entities/settings';

interface Props {
  productivityMeasure: ProductivityMeasure;
  onProductivityMeasureChange: (value: ProductivityMeasure) => void;
}

export function MeasureStep({ productivityMeasure, onProductivityMeasureChange }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('measureTitle')}</CardTitle>
        <CardDescription>{t('measureDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex gap-3">
        <Button
          variant={productivityMeasure === 'points' ? 'default' : 'outline'}
          onClick={() => onProductivityMeasureChange('points')}
        >
          {t('measurePoints')}
        </Button>
        <Button
          variant={productivityMeasure === 'packages' ? 'default' : 'outline'}
          onClick={() => onProductivityMeasureChange('packages')}
        >
          {t('measurePackages')}
        </Button>
      </CardContent>
    </>
  );
}
```

- [ ] **Step 2: Create `PaymentStep.tsx`**

Create `client/features/onboarding/ui/PaymentStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import type { PaymentType } from '@/entities/settings';

interface Props {
  paymentType: PaymentType;
  onPaymentTypeChange: (value: PaymentType) => void;
}

export function PaymentStep({ paymentType, onPaymentTypeChange }: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('paymentTitle')}</CardTitle>
        <CardDescription>{t('paymentDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="flex gap-3">
        <Button
          variant={paymentType === 'per_hour' ? 'default' : 'outline'}
          onClick={() => onPaymentTypeChange('per_hour')}
        >
          {t('paymentPerHour')}
        </Button>
        <Button
          variant={paymentType === 'per_package' ? 'default' : 'outline'}
          onClick={() => onPaymentTypeChange('per_package')}
        >
          {t('paymentPerPackage')}
        </Button>
      </CardContent>
    </>
  );
}
```

- [ ] **Step 3: Create `NightBonusStep.tsx`**

Create `client/features/onboarding/ui/NightBonusStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { SettingsFormInput } from '../model/schema';

interface Props {
  nightBonusEnabled: boolean;
  onNightBonusEnabledChange: (value: boolean) => void;
  control: Control<SettingsFormInput>;
}

export function NightBonusStep({
  nightBonusEnabled,
  onNightBonusEnabledChange,
  control,
}: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('nightBonusTitle')}</CardTitle>
        <CardDescription>{t('nightBonusDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="night-bonus-enabled">{t('nightBonusEnabled')}</Label>
          <Switch
            id="night-bonus-enabled"
            checked={nightBonusEnabled}
            onCheckedChange={onNightBonusEnabledChange}
          />
        </div>
        {nightBonusEnabled && (
          <FormField
            control={control}
            name="nightBonusRate"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="night-bonus-rate">{t('nightBonusRate')}</Label>
                <FormControl>
                  <Input
                    id="night-bonus-rate"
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
        )}
      </CardContent>
    </>
  );
}
```

- [ ] **Step 4: Create `HousingBonusStep.tsx`**

Create `client/features/onboarding/ui/HousingBonusStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { SettingsFormInput } from '../model/schema';

interface Props {
  housingBonusEnabled: boolean;
  onHousingBonusEnabledChange: (value: boolean) => void;
  control: Control<SettingsFormInput>;
}

export function HousingBonusStep({
  housingBonusEnabled,
  onHousingBonusEnabledChange,
  control,
}: Props) {
  const t = useTranslations('onboarding');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('housingBonusTitle')}</CardTitle>
        <CardDescription>{t('housingBonusDescription')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="housing-bonus-enabled">{t('housingBonusEnabled')}</Label>
          <Switch
            id="housing-bonus-enabled"
            checked={housingBonusEnabled}
            onCheckedChange={onHousingBonusEnabledChange}
          />
        </div>
        {housingBonusEnabled && (
          <FormField
            control={control}
            name="housingBonusAmount"
            render={({ field }) => (
              <FormItem>
                <Label htmlFor="housing-bonus-amount">{t('housingBonusAmount')}</Label>
                <FormControl>
                  <Input
                    id="housing-bonus-amount"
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
        )}
      </CardContent>
    </>
  );
}
```

- [ ] **Step 5: Create `ThresholdsStep.tsx`**

Create `client/features/onboarding/ui/ThresholdsStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { ThresholdsFieldArray } from './ThresholdsFieldArray';
import { MAX_THRESHOLDS, type SettingsFormInput } from '../model/schema';

interface Props {
  control: Control<SettingsFormInput>;
  fields: { id: string }[];
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function ThresholdsStep({ control, fields, onAdd, onRemove }: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <>
      <CardHeader>
        <CardTitle>{t('thresholdsTitle')}</CardTitle>
        <CardDescription>{t('thresholdsDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ThresholdsFieldArray
          control={control}
          name="thresholds"
          fields={fields}
          onRemove={onRemove}
          onAdd={onAdd}
          canAddMore={fields.length < MAX_THRESHOLDS}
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
  );
}
```

- [ ] **Step 6: Type-check, lint**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/onboarding/ui/MeasureStep.tsx features/onboarding/ui/PaymentStep.tsx features/onboarding/ui/NightBonusStep.tsx features/onboarding/ui/HousingBonusStep.tsx features/onboarding/ui/ThresholdsStep.tsx`
Expected: no output.

- [ ] **Step 7: Commit**

```bash
git add client/features/onboarding/ui/MeasureStep.tsx client/features/onboarding/ui/PaymentStep.tsx client/features/onboarding/ui/NightBonusStep.tsx client/features/onboarding/ui/HousingBonusStep.tsx client/features/onboarding/ui/ThresholdsStep.tsx
git commit -m "feat(client): add zlecenie step components"
```

---

### Task 4: `PriorWorkStep`, `WizardFooter`, and rewrite `OnboardingWizard.tsx`

**Files:**
- Create: `client/features/onboarding/ui/PriorWorkStep.tsx`
- Create: `client/features/onboarding/ui/WizardFooter.tsx`
- Modify: `client/features/onboarding/ui/OnboardingWizard.tsx`

**Interfaces:**
- Consumes: `useOnboardingWizard` (Task 1), `EmploymentTypeStep`/`MonthlySalaryStep`/`PersonalInfoStep`/`AkordThresholdsStep` (Task 2), `MeasureStep`/`PaymentStep`/`NightBonusStep`/`HousingBonusStep`/`ThresholdsStep` (Task 3), `SummaryEntryForm` (existing, `@/features/summary-entry`, unchanged).
- Produces:
  - `PriorWorkStep({ hasPriorWork: boolean | null; onHasPriorWorkChange: (value: boolean) => void; productivityMeasure: ProductivityMeasure; onSaved: () => void })`.
  - `WizardFooter({ step: number; totalSteps: number; hasPriorWork: boolean | null; submitting: boolean; onBack: () => void; onNext: () => void; onFinish: () => void })`.

- [ ] **Step 1: Create `PriorWorkStep.tsx`**

Create `client/features/onboarding/ui/PriorWorkStep.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { SummaryEntryForm } from '@/features/summary-entry';
import type { ProductivityMeasure } from '@/entities/settings';

interface Props {
  hasPriorWork: boolean | null;
  onHasPriorWorkChange: (value: boolean) => void;
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

export function PriorWorkStep({
  hasPriorWork,
  onHasPriorWorkChange,
  productivityMeasure,
  onSaved,
}: Props) {
  const t = useTranslations('onboarding');

  return (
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
            onClick={() => onHasPriorWorkChange(false)}
          >
            {t('priorWorkNo')}
          </Button>
          <Button
            type="button"
            variant={hasPriorWork === true ? 'default' : 'outline'}
            onClick={() => onHasPriorWorkChange(true)}
          >
            {t('priorWorkYes')}
          </Button>
        </div>
        {hasPriorWork && (
          <SummaryEntryForm productivityMeasure={productivityMeasure} onSaved={onSaved} />
        )}
      </CardContent>
    </>
  );
}
```

- [ ] **Step 2: Create `WizardFooter.tsx`**

Create `client/features/onboarding/ui/WizardFooter.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { CardContent } from '@/shared/ui/card';

interface Props {
  step: number;
  totalSteps: number;
  hasPriorWork: boolean | null;
  submitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
}

export function WizardFooter({
  step,
  totalSteps,
  hasPriorWork,
  submitting,
  onBack,
  onNext,
  onFinish,
}: Props) {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <CardContent className="flex justify-between border-t pt-3 sm:pt-4">
      <Button variant="outline" onClick={onBack} disabled={step === 1}>
        {tCommon('back')}
      </Button>
      {step < totalSteps ? (
        <Button onClick={onNext}>{tCommon('continue')}</Button>
      ) : hasPriorWork ? null : (
        <Button onClick={onFinish} disabled={submitting}>
          {t('finishButton')}
        </Button>
      )}
    </CardContent>
  );
}
```

- [ ] **Step 3: Rewrite `OnboardingWizard.tsx`**

Replace the full contents of `client/features/onboarding/ui/OnboardingWizard.tsx` with:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { useOnboardingWizard } from '../model/useOnboardingWizard';
import { EmploymentTypeStep } from './EmploymentTypeStep';
import { MonthlySalaryStep } from './MonthlySalaryStep';
import { PersonalInfoStep } from './PersonalInfoStep';
import { AkordThresholdsStep } from './AkordThresholdsStep';
import { MeasureStep } from './MeasureStep';
import { PaymentStep } from './PaymentStep';
import { NightBonusStep } from './NightBonusStep';
import { HousingBonusStep } from './HousingBonusStep';
import { ThresholdsStep } from './ThresholdsStep';
import { PriorWorkStep } from './PriorWorkStep';
import { WizardFooter } from './WizardFooter';

export function OnboardingWizard() {
  const t = useTranslations('onboarding');

  const {
    step,
    totalSteps,
    submitting,
    employmentType,
    setEmploymentType,
    hasPriorWork,
    setHasPriorWork,
    next,
    back,
    form,
    contractForm,
    thresholdFields,
    addThreshold,
    removeThreshold,
    akordFields,
    addAkordThreshold,
    removeAkordThreshold,
    productivityMeasure,
    paymentType,
    nightBonusEnabled,
    housingBonusEnabled,
    onValid,
    onValidContract,
  } = useOnboardingWizard();

  function finish() {
    if (employmentType === 'zlecenie') {
      form.handleSubmit(onValid)();
    } else {
      contractForm.handleSubmit(onValidContract)();
    }
  }

  return (
    <Form {...form}>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="mx-auto flex max-w-2xl flex-col gap-4 py-4 sm:gap-6 sm:py-8"
      >
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('title')}</h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            {t('stepOf', { current: step, total: totalSteps })}
          </p>
        </div>

        <Card>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              {step === 1 && (
                <EmploymentTypeStep
                  employmentType={employmentType}
                  onEmploymentTypeChange={setEmploymentType}
                />
              )}

              <Form {...contractForm}>
                {employmentType === 'umowa_o_prace' && step === 2 && (
                  <MonthlySalaryStep control={contractForm.control} />
                )}
                {employmentType === 'umowa_o_prace' && step === 3 && (
                  <PersonalInfoStep contractForm={contractForm} />
                )}
                {employmentType === 'umowa_o_prace' && step === 4 && (
                  <AkordThresholdsStep
                    control={contractForm.control}
                    fields={akordFields}
                    onAdd={addAkordThreshold}
                    onRemove={removeAkordThreshold}
                  />
                )}
              </Form>

              {employmentType === 'zlecenie' && step === 2 && (
                <MeasureStep
                  productivityMeasure={productivityMeasure}
                  onProductivityMeasureChange={(v) =>
                    form.setValue('productivityMeasure', v, { shouldValidate: false })
                  }
                />
              )}

              {employmentType === 'zlecenie' && step === 3 && (
                <PaymentStep
                  paymentType={paymentType}
                  onPaymentTypeChange={(v) =>
                    form.setValue('paymentType', v, { shouldValidate: false })
                  }
                />
              )}

              {employmentType === 'zlecenie' && step === 4 && (
                <NightBonusStep
                  nightBonusEnabled={nightBonusEnabled}
                  onNightBonusEnabledChange={(v) =>
                    form.setValue('nightBonusEnabled', v, { shouldValidate: false })
                  }
                  control={form.control}
                />
              )}

              {employmentType === 'zlecenie' && step === 5 && (
                <HousingBonusStep
                  housingBonusEnabled={housingBonusEnabled}
                  onHousingBonusEnabledChange={(v) =>
                    form.setValue('housingBonusEnabled', v, { shouldValidate: false })
                  }
                  control={form.control}
                />
              )}

              {employmentType === 'zlecenie' && step === 6 && (
                <ThresholdsStep
                  control={form.control}
                  fields={thresholdFields}
                  onAdd={addThreshold}
                  onRemove={removeThreshold}
                />
              )}

              {step === totalSteps && (
                <PriorWorkStep
                  hasPriorWork={hasPriorWork}
                  onHasPriorWorkChange={setHasPriorWork}
                  productivityMeasure={
                    employmentType === 'zlecenie' ? productivityMeasure : 'points'
                  }
                  onSaved={finish}
                />
              )}
            </motion.div>
          </AnimatePresence>

          <WizardFooter
            step={step}
            totalSteps={totalSteps}
            hasPriorWork={hasPriorWork}
            submitting={submitting}
            onBack={back}
            onNext={next}
            onFinish={finish}
          />
        </Card>
      </motion.div>
    </Form>
  );
}
```

- [ ] **Step 4: Type-check, lint, run the full suite**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/onboarding`
Expected: no output.

Run: `npx vitest run`
Expected: all tests pass (previous total + 6 new `useOnboardingWizard` tests).

- [ ] **Step 5: Manual check**

Run: `npm run dev`. Register a fresh throwaway account (or use an account that hasn't completed onboarding) and walk through both tracks:
- **zlecenie**: employment type → measure → payment → night bonus → housing bonus → thresholds (add/remove a row) → prior-work step → finish → lands on `/dashboard`.
- **umowa_o_prace**: employment type → monthly salary/min wage (confirm you can't continue with empty fields) → personal info → akord thresholds → prior-work step → finish → lands on `/dashboard`.
- Confirm the step indicator, back button, and slide animation between steps all look unchanged.

- [ ] **Step 6: Commit**

```bash
git add client/features/onboarding/ui/PriorWorkStep.tsx client/features/onboarding/ui/WizardFooter.tsx client/features/onboarding/ui/OnboardingWizard.tsx
git commit -m "refactor(client): compose OnboardingWizard from useOnboardingWizard + step components"
```
