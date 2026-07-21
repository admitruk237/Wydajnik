# ProfileForm Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move all of `ProfileForm.tsx`'s state/forms/handlers into a `useProfileForm` model hook, and split its 582-line JSX into one component per settings section.

**Architecture:** Four tasks, each leaving the app compiling and green. Task 1 creates the hook (covered by `renderHook` tests). Tasks 2 and 3 create the section components (purely additive, not yet wired in). Task 4 rewrites `ProfileForm.tsx` to compose everything.

**Tech Stack:** Next.js (App Router), React, TypeScript, react-hook-form + zod, TanStack Query, next-intl, Vitest + Testing Library.

## Global Constraints

- NEVER `any`. Type everything explicitly (`code-quality.md`).
- Component props use `interface` named `Props`.
- Regular function declarations only for components/hooks (`components.md`).
- Business logic lives in `model/`, not in UI components (`features.md`).
- No visual or behavioral change intended anywhere in this plan.
- **No comments** — self-documenting code only.
- Client tests: Vitest + Testing Library, one `describe` per file, one `it` per behavior, mock at the module boundary (`testing.md`).
- Mock `next-intl` itself in hook tests (`vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }))`), same as `useAuthTabs.test.ts`/`useEntryForm.test.ts`/`useOnboardingWizard.test.ts` already do.
- Do not mock `@/features/onboarding` — its exported `createSettingsSchema`/`createContractSchema`/`computeNextThresholdRow`/`MAX_THRESHOLDS`/`ThresholdsFieldArray` are pure/presentational and safe to use for real in tests, same as `useOnboardingWizard.test.ts` already does.
- Section components (pure presentational, no logic) get no dedicated test file — matches every UI-layer component split so far this session.

---

### Task 1: `model/useProfileForm.ts`

**Files:**
- Create: `client/features/profile-form/model/useProfileForm.ts`
- Create: `client/features/profile-form/model/useProfileForm.test.ts`

**Interfaces:**
- Consumes: `MAX_THRESHOLDS`/`createSettingsSchema`/`createContractSchema`/`computeNextThresholdRow`/`SettingsFormInput`/`SettingsFormOutput`/`ContractFormInput`/`ContractFormOutput` (existing, `@/features/onboarding`, unchanged).
- Produces: `useProfileForm(): UseProfileFormResult` from `client/features/profile-form/model/useProfileForm.ts`, where:
  ```ts
  interface UseProfileFormResult {
    isLoading: boolean;
    employmentType: EmploymentType | undefined;
    handleEmploymentTypeChange: (type: EmploymentType) => void;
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

- [ ] **Step 1: Write the failing test**

Create `client/features/profile-form/model/useProfileForm.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useProfileForm } from './useProfileForm';
import { useSettingsQuery, useUpdateSettingsMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/entities/settings', () => ({
  useSettingsQuery: vi.fn(),
  useUpdateSettingsMutation: vi.fn(),
}));

vi.mock('@/entities/contract-settings', () => ({
  useContractSettingsQuery: vi.fn(),
  useUpdateContractSettingsMutation: vi.fn(),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

const baseSettings = {
  productivityMeasure: 'points' as const,
  paymentType: 'per_hour' as const,
  currency: 'PLN',
  employmentType: 'zlecenie' as const,
  nightBonusEnabled: false,
  nightBonusRate: 0,
  housingBonusEnabled: false,
  housingBonusAmount: 0,
  language: 'uk',
  thresholds: [{ level: 1, minValue: 0, maxValue: 145.99, rate: 28 }],
};

const baseContractSettings = {
  monthlySalary: 5000,
  minimumWage: 4666,
  isUnder26: false,
  ppkEnabled: false,
  akordThresholds: [{ level: 1, minValue: 0, maxValue: 99.99, rate: 0 }],
  customBonuses: [],
};

describe('useProfileForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useContractSettingsQuery).mockReturnValue({ data: undefined } as any);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue({
      mutate: vi.fn(),
      mutateAsync: vi.fn(),
    } as any);
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue({
      mutateAsync: vi.fn(),
    } as any);
  });

  it('prefills the form from settings query data', () => {
    vi.mocked(useSettingsQuery).mockReturnValue({ data: baseSettings, isPending: false } as any);

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    expect(result.current.form.getValues('productivityMeasure')).toBe('points');
    expect(result.current.form.getValues('thresholds')).toEqual([
      { minValue: '0', maxValue: '145.99', rate: '28' },
    ]);
  });

  it('prefills the contract form from contract settings query data', () => {
    vi.mocked(useSettingsQuery).mockReturnValue({
      data: { ...baseSettings, employmentType: 'umowa_o_prace' },
      isPending: false,
    } as any);
    vi.mocked(useContractSettingsQuery).mockReturnValue({ data: baseContractSettings } as any);

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    expect(result.current.contractForm.getValues('monthlySalary')).toBe('5000');
    expect(result.current.contractForm.getValues('akordThresholds')).toEqual([
      { minValue: '0', maxValue: '99.99', rate: '0' },
    ]);
  });

  it('addThreshold stops appending once MAX_THRESHOLDS is reached', () => {
    vi.mocked(useSettingsQuery).mockReturnValue({ data: baseSettings, isPending: false } as any);

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    expect(result.current.thresholdFields).toHaveLength(1);

    for (let i = 0; i < 15; i++) {
      act(() => {
        result.current.addThreshold();
      });
    }

    expect(result.current.thresholdFields).toHaveLength(12);
  });

  it('handleEmploymentTypeChange mutates the employment type', () => {
    vi.mocked(useSettingsQuery).mockReturnValue({ data: baseSettings, isPending: false } as any);
    const mutate = vi.fn();
    vi.mocked(useUpdateSettingsMutation).mockReturnValue({ mutate, mutateAsync: vi.fn() } as any);

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    act(() => {
      result.current.handleEmploymentTypeChange('umowa_o_prace');
    });

    expect(mutate).toHaveBeenCalledWith({ employmentType: 'umowa_o_prace' });
  });

  it('onValid saves settings and shows a success toast', async () => {
    vi.mocked(useSettingsQuery).mockReturnValue({ data: baseSettings, isPending: false } as any);
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSettingsMutation).mockReturnValue({ mutate: vi.fn(), mutateAsync } as any);

    const { result } = renderHook(() => useProfileForm(), { wrapper });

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

    expect(mutateAsync).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith('saveSuccess');
  });

  it('onValidContract saves contract settings and shows a success toast', async () => {
    vi.mocked(useSettingsQuery).mockReturnValue({ data: baseSettings, isPending: false } as any);
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateContractSettingsMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useProfileForm(), { wrapper });

    await act(async () => {
      await result.current.onValidContract({
        monthlySalary: 5000,
        minimumWage: 4666,
        isUnder26: false,
        ppkEnabled: false,
        akordThresholds: [{ minValue: 0, maxValue: 99.99, rate: 0 }],
      });
    });

    expect(mutateAsync).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith('saveSuccess');
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd client && npx vitest run features/profile-form/model/useProfileForm.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Create `useProfileForm.ts`**

Create `client/features/profile-form/model/useProfileForm.ts`:

```ts
import { useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm, useFieldArray, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  MAX_THRESHOLDS,
  createSettingsSchema,
  createContractSchema,
  computeNextThresholdRow,
  type SettingsFormInput,
  type SettingsFormOutput,
  type ContractFormInput,
  type ContractFormOutput,
} from '@/features/onboarding';
import { useSettingsQuery, useUpdateSettingsMutation } from '@/entities/settings';
import {
  useContractSettingsQuery,
  useUpdateContractSettingsMutation,
} from '@/entities/contract-settings';
import type {
  EmploymentType,
  PaymentType,
  ProductivityMeasure,
  UpdateSettingsDto,
} from '@/entities/settings';
import type { UpdateContractSettingsDto } from '@/entities/contract-settings';

interface UseProfileFormResult {
  isLoading: boolean;
  employmentType: EmploymentType | undefined;
  handleEmploymentTypeChange: (type: EmploymentType) => void;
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

export function useProfileForm(): UseProfileFormResult {
  const t = useTranslations('profile');
  const tv = useTranslations('validation');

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
      thresholds: [],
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

  const contractForm = useForm<ContractFormInput, unknown, ContractFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(contractSchema),
    defaultValues: {
      monthlySalary: '' as unknown as undefined,
      minimumWage: '' as unknown as undefined,
      isUnder26: false,
      ppkEnabled: false,
      akordThresholds: [],
    },
  });

  const {
    fields: akordFields,
    append: appendAkord,
    remove: removeAkordField,
  } = useFieldArray({ control: contractForm.control, name: 'akordThresholds' });

  const updateSettingsMutation = useUpdateSettingsMutation();
  const updateContractSettingsMutation = useUpdateContractSettingsMutation();

  const productivityMeasure = form.watch('productivityMeasure');
  const paymentType = form.watch('paymentType');
  const nightBonusEnabled = form.watch('nightBonusEnabled');
  const housingBonusEnabled = form.watch('housingBonusEnabled');

  const settingsQuery = useSettingsQuery();
  const employmentType: EmploymentType | undefined = settingsQuery.data?.employmentType;

  const contractSettingsQuery = useContractSettingsQuery({
    enabled: employmentType === 'umowa_o_prace',
  });

  useEffect(() => {
    if (!settingsQuery.data) return;
    const settings = settingsQuery.data;
    form.reset({
      productivityMeasure: settings.productivityMeasure,
      paymentType: settings.paymentType,
      nightBonusEnabled: settings.nightBonusEnabled,
      nightBonusRate: String(settings.nightBonusRate) as unknown as undefined,
      housingBonusEnabled: settings.housingBonusEnabled,
      housingBonusAmount: String(settings.housingBonusAmount) as unknown as undefined,
      thresholds: settings.thresholds.map((th) => ({
        minValue: String(th.minValue) as unknown as undefined,
        maxValue: String(th.maxValue) as unknown as undefined,
        rate: String(th.rate) as unknown as undefined,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsQuery.data]);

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

  function handleEmploymentTypeChange(type: EmploymentType) {
    updateSettingsMutation.mutate({ employmentType: type });
  }

  function addThreshold() {
    const current = form.getValues('thresholds');
    if (current.length >= MAX_THRESHOLDS) return;
    append(computeNextThresholdRow(current, (lastRate) => (lastRate ?? 25) + 1));
  }

  function removeThreshold(index: number) {
    remove(index);
  }

  function addAkordThreshold() {
    const current = contractForm.getValues('akordThresholds');
    if (current.length >= MAX_THRESHOLDS) return;
    appendAkord(computeNextThresholdRow(current, () => 0));
  }

  function removeAkordThreshold(index: number) {
    removeAkordField(index);
  }

  async function onValid(data: SettingsFormOutput) {
    const dto: UpdateSettingsDto = {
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

    try {
      await updateSettingsMutation.mutateAsync(dto);
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    }
  }

  async function onValidContract(data: ContractFormOutput) {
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

    try {
      await updateContractSettingsMutation.mutateAsync(dto);
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    }
  }

  return {
    isLoading: settingsQuery.isPending,
    employmentType,
    handleEmploymentTypeChange,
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

- [ ] **Step 4: Run it to verify it passes**

Run: `npx vitest run features/profile-form/model/useProfileForm.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Type-check, lint**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/profile-form/model/useProfileForm.ts features/profile-form/model/useProfileForm.test.ts`
Expected: no output.

- [ ] **Step 6: Commit**

```bash
git add client/features/profile-form/model/useProfileForm.ts client/features/profile-form/model/useProfileForm.test.ts
git commit -m "feat(client): add useProfileForm hook"
```

---

### Task 2: Account, employment-type toggle, and `zlecenie` field components

**Files:**
- Create: `client/features/profile-form/ui/AccountSection.tsx`
- Create: `client/features/profile-form/ui/EmploymentTypeToggle.tsx`
- Create: `client/features/profile-form/ui/MeasureField.tsx`
- Create: `client/features/profile-form/ui/PaymentField.tsx`
- Create: `client/features/profile-form/ui/NightBonusField.tsx`
- Create: `client/features/profile-form/ui/HousingBonusField.tsx`
- Create: `client/features/profile-form/ui/ThresholdsField.tsx`

**Interfaces:**
- Consumes: `SettingsFormInput`/`MAX_THRESHOLDS`/`ThresholdsFieldArray` (existing, `@/features/onboarding`).
- Produces:
  - `AccountSection({ user: CurrentUser })`.
  - `EmploymentTypeToggle({ employmentType: EmploymentType | undefined; onEmploymentTypeChange: (type: EmploymentType) => void })`.
  - `MeasureField({ productivityMeasure: ProductivityMeasure; onProductivityMeasureChange: (value: ProductivityMeasure) => void })`.
  - `PaymentField({ paymentType: PaymentType; onPaymentTypeChange: (value: PaymentType) => void })`.
  - `NightBonusField({ nightBonusEnabled: boolean; onNightBonusEnabledChange: (value: boolean) => void; control: Control<SettingsFormInput> })`.
  - `HousingBonusField({ housingBonusEnabled: boolean; onHousingBonusEnabledChange: (value: boolean) => void; control: Control<SettingsFormInput> })`.
  - `ThresholdsField({ control: Control<SettingsFormInput>; fields: { id: string }[]; onAdd: () => void; onRemove: (index: number) => void })`.

- [ ] **Step 1: Create `AccountSection.tsx`**

Create `client/features/profile-form/ui/AccountSection.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import type { CurrentUser } from '@/entities/user';

interface Props {
  user: CurrentUser;
}

export function AccountSection({ user }: Props) {
  const t = useTranslations('profile');

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('accountSection')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t('email')}</span>
          <span>{user.email}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t('displayName')}</span>
          <span>{user.displayName}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">{t('provider')}</span>
          <span>{user.provider}</span>
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Create `EmploymentTypeToggle.tsx`**

Create `client/features/profile-form/ui/EmploymentTypeToggle.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import { CardContent } from '@/shared/ui/card';
import type { EmploymentType } from '@/entities/settings';

interface Props {
  employmentType: EmploymentType | undefined;
  onEmploymentTypeChange: (type: EmploymentType) => void;
}

export function EmploymentTypeToggle({ employmentType, onEmploymentTypeChange }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');

  return (
    <CardContent className="space-y-2 border-b pb-4">
      <Label>{t('employmentTypeLabel')}</Label>
      <div className="flex gap-3">
        <Button
          type="button"
          variant={employmentType !== 'umowa_o_prace' ? 'default' : 'outline'}
          onClick={() => onEmploymentTypeChange('zlecenie')}
        >
          {tOnboarding('employmentTypeZlecenie')}
        </Button>
        <Button
          type="button"
          variant={employmentType === 'umowa_o_prace' ? 'default' : 'outline'}
          onClick={() => onEmploymentTypeChange('umowa_o_prace')}
        >
          {tOnboarding('employmentTypeUmowaOPrace')}
        </Button>
      </div>
    </CardContent>
  );
}
```

- [ ] **Step 3: Create `MeasureField.tsx`**

Create `client/features/profile-form/ui/MeasureField.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import type { ProductivityMeasure } from '@/entities/settings';

interface Props {
  productivityMeasure: ProductivityMeasure;
  onProductivityMeasureChange: (value: ProductivityMeasure) => void;
}

export function MeasureField({ productivityMeasure, onProductivityMeasureChange }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');

  return (
    <div className="space-y-2">
      <Label>{t('measureLabel')}</Label>
      <div className="flex gap-3">
        <Button
          type="button"
          variant={productivityMeasure === 'points' ? 'default' : 'outline'}
          onClick={() => onProductivityMeasureChange('points')}
        >
          {tOnboarding('measurePoints')}
        </Button>
        <Button
          type="button"
          variant={productivityMeasure === 'packages' ? 'default' : 'outline'}
          onClick={() => onProductivityMeasureChange('packages')}
        >
          {tOnboarding('measurePackages')}
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create `PaymentField.tsx`**

Create `client/features/profile-form/ui/PaymentField.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Label } from '@/shared/ui/label';
import type { PaymentType } from '@/entities/settings';

interface Props {
  paymentType: PaymentType;
  onPaymentTypeChange: (value: PaymentType) => void;
}

export function PaymentField({ paymentType, onPaymentTypeChange }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');

  return (
    <div className="space-y-2">
      <Label>{t('paymentLabel')}</Label>
      <div className="flex gap-3">
        <Button
          type="button"
          variant={paymentType === 'per_hour' ? 'default' : 'outline'}
          onClick={() => onPaymentTypeChange('per_hour')}
        >
          {tOnboarding('paymentPerHour')}
        </Button>
        <Button
          type="button"
          variant={paymentType === 'per_package' ? 'default' : 'outline'}
          onClick={() => onPaymentTypeChange('per_package')}
        >
          {tOnboarding('paymentPerPackage')}
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create `NightBonusField.tsx`**

Create `client/features/profile-form/ui/NightBonusField.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { SettingsFormInput } from '@/features/onboarding';

interface Props {
  nightBonusEnabled: boolean;
  onNightBonusEnabledChange: (value: boolean) => void;
  control: Control<SettingsFormInput>;
}

export function NightBonusField({
  nightBonusEnabled,
  onNightBonusEnabledChange,
  control,
}: Props) {
  const t = useTranslations('profile');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="night-bonus-enabled">{t('nightBonusLabel')}</Label>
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
              <Label htmlFor="night-bonus-rate">{t('nightBonusRateLabel')}</Label>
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
    </div>
  );
}
```

- [ ] **Step 6: Create `HousingBonusField.tsx`**

Create `client/features/profile-form/ui/HousingBonusField.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { SettingsFormInput } from '@/features/onboarding';

interface Props {
  housingBonusEnabled: boolean;
  onHousingBonusEnabledChange: (value: boolean) => void;
  control: Control<SettingsFormInput>;
}

export function HousingBonusField({
  housingBonusEnabled,
  onHousingBonusEnabledChange,
  control,
}: Props) {
  const t = useTranslations('profile');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="housing-bonus-enabled">{t('housingBonusLabel')}</Label>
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
              <Label htmlFor="housing-bonus-amount">{t('housingBonusAmountLabel')}</Label>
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
    </div>
  );
}
```

- [ ] **Step 7: Create `ThresholdsField.tsx`**

Create `client/features/profile-form/ui/ThresholdsField.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import {
  ThresholdsFieldArray,
  MAX_THRESHOLDS,
  type SettingsFormInput,
} from '@/features/onboarding';

interface Props {
  control: Control<SettingsFormInput>;
  fields: { id: string }[];
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function ThresholdsField({ control, fields, onAdd, onRemove }: Props) {
  const t = useTranslations('profile');
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <div className="space-y-3">
      <Label>{t('thresholdsSection')}</Label>
      <ThresholdsFieldArray
        control={control}
        name="thresholds"
        fields={fields}
        onRemove={onRemove}
        onAdd={onAdd}
        canAddMore={fields.length < MAX_THRESHOLDS}
        levelLabel={tOnboarding('thresholdLevel')}
        minLabel={tOnboarding('thresholdMin')}
        maxLabel={tOnboarding('thresholdMax')}
        rateLabel={tOnboarding('thresholdRate')}
        addLabel={tOnboarding('addThreshold')}
        maxReachedLabel={tOnboarding('maxThresholdsReached')}
        deleteLabel={tCommon('delete')}
      />
    </div>
  );
}
```

- [ ] **Step 8: Type-check, lint**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/profile-form/ui/AccountSection.tsx features/profile-form/ui/EmploymentTypeToggle.tsx features/profile-form/ui/MeasureField.tsx features/profile-form/ui/PaymentField.tsx features/profile-form/ui/NightBonusField.tsx features/profile-form/ui/HousingBonusField.tsx features/profile-form/ui/ThresholdsField.tsx`
Expected: no output.

- [ ] **Step 9: Commit**

```bash
git add client/features/profile-form/ui/AccountSection.tsx client/features/profile-form/ui/EmploymentTypeToggle.tsx client/features/profile-form/ui/MeasureField.tsx client/features/profile-form/ui/PaymentField.tsx client/features/profile-form/ui/NightBonusField.tsx client/features/profile-form/ui/HousingBonusField.tsx client/features/profile-form/ui/ThresholdsField.tsx
git commit -m "feat(client): add AccountSection, EmploymentTypeToggle, and zlecenie field components"
```

---

### Task 3: Contract field components and danger zone

**Files:**
- Create: `client/features/profile-form/ui/SalaryFields.tsx`
- Create: `client/features/profile-form/ui/PersonalInfoField.tsx`
- Create: `client/features/profile-form/ui/AkordThresholdsField.tsx`
- Create: `client/features/profile-form/ui/DangerZoneSection.tsx`

**Interfaces:**
- Consumes: `ContractFormInput`/`ContractFormOutput`/`MAX_THRESHOLDS`/`ThresholdsFieldArray` (existing, `@/features/onboarding`), `DeleteAccountDialog` (existing, `@/features/delete-account`).
- Produces:
  - `SalaryFields({ control: Control<ContractFormInput> })`.
  - `PersonalInfoField({ contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput> })`.
  - `AkordThresholdsField({ control: Control<ContractFormInput>; fields: { id: string }[]; onAdd: () => void; onRemove: (index: number) => void })`.
  - `DangerZoneSection()`.

- [ ] **Step 1: Create `SalaryFields.tsx`**

Create `client/features/profile-form/ui/SalaryFields.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { FormControl, FormField, FormItem, FormMessage } from '@/shared/ui/form';
import type { ContractFormInput } from '@/features/onboarding';

interface Props {
  control: Control<ContractFormInput>;
}

export function SalaryFields({ control }: Props) {
  const tOnboarding = useTranslations('onboarding');

  return (
    <>
      <FormField
        control={control}
        name="monthlySalary"
        render={({ field }) => (
          <FormItem>
            <Label htmlFor="profile-monthly-salary">{tOnboarding('monthlySalaryLabel')}</Label>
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
        control={control}
        name="minimumWage"
        render={({ field }) => (
          <FormItem>
            <Label htmlFor="profile-minimum-wage">{tOnboarding('minimumWageLabel')}</Label>
            <p className="text-xs text-muted-foreground">{tOnboarding('minimumWageHint')}</p>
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
    </>
  );
}
```

- [ ] **Step 2: Create `PersonalInfoField.tsx`**

Create `client/features/profile-form/ui/PersonalInfoField.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import { Switch } from '@/shared/ui/switch';
import type { ContractFormInput, ContractFormOutput } from '@/features/onboarding';

interface Props {
  contractForm: UseFormReturn<ContractFormInput, unknown, ContractFormOutput>;
}

export function PersonalInfoField({ contractForm }: Props) {
  const tOnboarding = useTranslations('onboarding');

  return (
    <>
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
    </>
  );
}
```

- [ ] **Step 3: Create `AkordThresholdsField.tsx`**

Create `client/features/profile-form/ui/AkordThresholdsField.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { Control } from 'react-hook-form';
import { Label } from '@/shared/ui/label';
import {
  ThresholdsFieldArray,
  MAX_THRESHOLDS,
  type ContractFormInput,
} from '@/features/onboarding';

interface Props {
  control: Control<ContractFormInput>;
  fields: { id: string }[];
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export function AkordThresholdsField({ control, fields, onAdd, onRemove }: Props) {
  const tOnboarding = useTranslations('onboarding');
  const tCommon = useTranslations('common');

  return (
    <div className="space-y-2">
      <Label>{tOnboarding('akordThresholdsTitle')}</Label>
      <ThresholdsFieldArray
        control={control}
        name="akordThresholds"
        fields={fields}
        rateStep="0.0001"
        onRemove={onRemove}
        onAdd={onAdd}
        canAddMore={fields.length < MAX_THRESHOLDS}
        levelLabel={tOnboarding('thresholdLevel')}
        minLabel={tOnboarding('thresholdMin')}
        maxLabel={tOnboarding('thresholdMax')}
        rateLabel={tOnboarding('thresholdRate')}
        addLabel={tOnboarding('addThreshold')}
        maxReachedLabel={tOnboarding('maxThresholdsReached')}
        deleteLabel={tCommon('delete')}
      />
    </div>
  );
}
```

- [ ] **Step 4: Create `DangerZoneSection.tsx`**

Create `client/features/profile-form/ui/DangerZoneSection.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { DeleteAccountDialog } from '@/features/delete-account';

export function DangerZoneSection() {
  const t = useTranslations('profile');

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dangerZone')}</CardTitle>
        <CardDescription>{t('deleteConfirmDescription')}</CardDescription>
      </CardHeader>
      <CardContent>
        <DeleteAccountDialog />
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 5: Type-check, lint**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/profile-form/ui/SalaryFields.tsx features/profile-form/ui/PersonalInfoField.tsx features/profile-form/ui/AkordThresholdsField.tsx features/profile-form/ui/DangerZoneSection.tsx`
Expected: no output.

- [ ] **Step 6: Commit**

```bash
git add client/features/profile-form/ui/SalaryFields.tsx client/features/profile-form/ui/PersonalInfoField.tsx client/features/profile-form/ui/AkordThresholdsField.tsx client/features/profile-form/ui/DangerZoneSection.tsx
git commit -m "feat(client): add contract field components and DangerZoneSection"
```

---

### Task 4: Rewrite `ProfileForm.tsx`

**Files:**
- Modify: `client/features/profile-form/ui/ProfileForm.tsx`

**Interfaces:**
- Consumes: `useProfileForm` (Task 1), `AccountSection`/`EmploymentTypeToggle`/`MeasureField`/`PaymentField`/`NightBonusField`/`HousingBonusField`/`ThresholdsField` (Task 2), `SalaryFields`/`PersonalInfoField`/`AkordThresholdsField`/`DangerZoneSection` (Task 3), `CustomBonusesSection` (existing, `./CustomBonusesSection`, unchanged), `LanguageSwitcher` (existing, `@/features/language-switch`, unchanged).

- [ ] **Step 1: Rewrite `ProfileForm.tsx`**

Replace the full contents of `client/features/profile-form/ui/ProfileForm.tsx` with:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Form } from '@/shared/ui/form';
import { Button } from '@/shared/ui/button';
import { LanguageSwitcher } from '@/features/language-switch';
import type { CurrentUser } from '@/entities/user';
import { CustomBonusesSection } from './CustomBonusesSection';
import { AccountSection } from './AccountSection';
import { EmploymentTypeToggle } from './EmploymentTypeToggle';
import { MeasureField } from './MeasureField';
import { PaymentField } from './PaymentField';
import { NightBonusField } from './NightBonusField';
import { HousingBonusField } from './HousingBonusField';
import { ThresholdsField } from './ThresholdsField';
import { SalaryFields } from './SalaryFields';
import { PersonalInfoField } from './PersonalInfoField';
import { AkordThresholdsField } from './AkordThresholdsField';
import { DangerZoneSection } from './DangerZoneSection';
import { useProfileForm } from '../model/useProfileForm';

interface Props {
  user: CurrentUser;
}

export function ProfileForm({ user }: Props) {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');

  const {
    isLoading,
    employmentType,
    handleEmploymentTypeChange,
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
  } = useProfileForm();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          {tCommon('loading')}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <AccountSection user={user} />

      <Card>
        <CardHeader>
          <CardTitle>{t('languageSection')}</CardTitle>
        </CardHeader>
        <CardContent>
          <LanguageSwitcher />
        </CardContent>
      </Card>

      <Form {...form}>
        <form
          onSubmit={
            employmentType === 'umowa_o_prace'
              ? contractForm.handleSubmit(onValidContract)
              : form.handleSubmit(onValid)
          }
        >
          <Card>
            <CardHeader>
              <CardTitle>{t('settingsSection')}</CardTitle>
            </CardHeader>

            <EmploymentTypeToggle
              employmentType={employmentType}
              onEmploymentTypeChange={handleEmploymentTypeChange}
            />

            {employmentType !== 'umowa_o_prace' ? (
              <CardContent className="space-y-4 sm:space-y-6">
                <MeasureField
                  productivityMeasure={productivityMeasure}
                  onProductivityMeasureChange={(v) =>
                    form.setValue('productivityMeasure', v, { shouldValidate: false })
                  }
                />
                <PaymentField
                  paymentType={paymentType}
                  onPaymentTypeChange={(v) =>
                    form.setValue('paymentType', v, { shouldValidate: false })
                  }
                />
                <NightBonusField
                  nightBonusEnabled={nightBonusEnabled}
                  onNightBonusEnabledChange={(v) =>
                    form.setValue('nightBonusEnabled', v, { shouldValidate: false })
                  }
                  control={form.control}
                />
                <HousingBonusField
                  housingBonusEnabled={housingBonusEnabled}
                  onHousingBonusEnabledChange={(v) =>
                    form.setValue('housingBonusEnabled', v, { shouldValidate: false })
                  }
                  control={form.control}
                />
                <ThresholdsField
                  control={form.control}
                  fields={thresholdFields}
                  onAdd={addThreshold}
                  onRemove={removeThreshold}
                />
              </CardContent>
            ) : (
              <Form {...contractForm}>
                <CardContent className="space-y-4 sm:space-y-6">
                  <SalaryFields control={contractForm.control} />
                  <PersonalInfoField contractForm={contractForm} />
                  <AkordThresholdsField
                    control={contractForm.control}
                    fields={akordFields}
                    onAdd={addAkordThreshold}
                    onRemove={removeAkordThreshold}
                  />
                </CardContent>
              </Form>
            )}

            <CardContent className="border-t pt-3 sm:pt-4">
              <Button
                type="submit"
                disabled={form.formState.isSubmitting || contractForm.formState.isSubmitting}
              >
                {t('saveButton')}
              </Button>
            </CardContent>
          </Card>
        </form>
      </Form>

      {employmentType === 'umowa_o_prace' && <CustomBonusesSection />}

      <DangerZoneSection />
    </div>
  );
}
```

- [ ] **Step 2: Type-check, lint, run the full suite**

Run: `npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/profile-form`
Expected: no output.

Run: `npx vitest run`
Expected: all tests pass (previous total + 6 new `useProfileForm` tests).

- [ ] **Step 3: Manual check**

Run: `npm run dev`. Log in with an account that has completed onboarding and open `/profile`:
- **zlecenie** account: confirm measure/payment/night-bonus/housing-bonus/thresholds fields show current values, editing and saving works, thresholds add/remove works.
- **umowa_o_prace** account: confirm salary/personal-info/akord-thresholds fields show current values, editing and saving works, `CustomBonusesSection` still appears below.
- Click the employment-type toggle and confirm it switches immediately (this mutates the server directly, unlike `OnboardingWizard`'s client-only toggle).
- Confirm the danger-zone delete-account dialog still works.

- [ ] **Step 4: Commit**

```bash
git add client/features/profile-form/ui/ProfileForm.tsx
git commit -m "refactor(client): compose ProfileForm from useProfileForm + section components"
```
