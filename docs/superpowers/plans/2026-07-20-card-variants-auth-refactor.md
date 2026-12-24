# Card Variants + Auth-Login Modal Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify the "white rounded surface" styling behind one `Card` `cva` definition (consumed by both `Card` and `DialogContent`), deduplicate the auth-modal wrapper into one `AuthDialog` component, and split `LoginRegisterCard.tsx` into a `model/` hook plus two focused tab-panel components.

**Architecture:** Pure refactor, no new runtime behavior. Task 1 touches only `shared/ui/card.tsx` and `shared/ui/dialog.tsx` (visual parity, verified manually — shadcn wrappers are excluded from unit tests per `testing.md`). Task 2 extracts a new `AuthDialog` component and rewires its two existing call sites. Task 3 moves all business logic out of `LoginRegisterCard.tsx` into a new hook (covered by a new `renderHook` test suite — the first real test coverage this logic has had) and splits the JSX into two panel components.

**Tech Stack:** Next.js (App Router), React, TypeScript, Tailwind CSS, `class-variance-authority` (already a dependency, used today in `shared/ui/button.tsx`), react-hook-form + zod, TanStack Query, next-intl, Vitest + Testing Library.

## Global Constraints

- NEVER `any`. Type everything explicitly (`code-quality.md`).
- Component props use `interface` named `Props` (component files); shadcn primitives keep their own existing `interface <Name>Props` style (see `button.tsx`).
- Regular function declarations only for components/hooks — `export function X()`, never arrow (`components.md`).
- No inline `style={{}}` — Tailwind only (`code-quality.md`).
- FSD import direction: `app → widgets → features → entities → shared`; a feature imports another feature only through its public `index.ts` (`features.md`).
- Business logic lives in `model/`, not in UI components (`features.md`, `components.md`).
- Styling lives in the root/shared component that owns the look — callers never override it with one-off `className` (`components.md`, confirmed for this plan: `AuthDialog` owns `max-w-md`, callers pass no className).
- Handlers named `handle*`; business callback props named `on*` (`naming.md`).
- No visual change intended anywhere in this plan — Task 1 must reproduce today's computed classes exactly.
- Client tests: Vitest + Testing Library, one `describe` per file, one `it` per behavior, mock at the module boundary (`testing.md`).

---

### Task 1: `cardVariants` in `shared/ui/card.tsx`, consumed by `DialogContent`

**Files:**
- Modify: `client/shared/ui/card.tsx`
- Modify: `client/shared/ui/dialog.tsx`

**Interfaces:**
- Consumes: nothing new (uses existing `cn` from `@/shared/lib/cn`, `cva`/`VariantProps` from `class-variance-authority`, already a project dependency).
- Produces: `cardVariants` — a `cva` function exported from `client/shared/ui/card.tsx`, callable as `cardVariants({ surface?: 'page' | 'modal', className?: string })` returning a class string. `Card`'s props gain an optional `surface?: 'page' | 'modal'` (defaults to `'page'`, so every existing `<Card>` call site is unaffected).

- [ ] **Step 1: Replace the hardcoded class string in `Card` with `cardVariants`**

Open `client/shared/ui/card.tsx`. Replace the whole file with:

```tsx
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/shared/lib/cn"

const cardVariants = cva("rounded-lg border", {
  variants: {
    surface: {
      page: "bg-card text-card-foreground shadow-sm",
      modal: "bg-background border-border/50 shadow-lg backdrop-blur-md dark:bg-qf-bg/90",
    },
  },
  defaultVariants: {
    surface: "page",
  },
})

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, surface, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(cardVariants({ surface, className }))}
      {...props}
    />
  )
)
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1 p-4 sm:space-y-1.5 sm:p-6", className)}
    {...props}
  />
))
CardHeader.displayName = "CardHeader"

const CardTitle = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight sm:text-2xl",
      className
    )}
    {...props}
  />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("p-4 pt-0 sm:p-6 sm:pt-0", className)} {...props} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center p-4 pt-0 sm:p-6 sm:pt-0", className)}
    {...props}
  />
))
CardFooter.displayName = "CardFooter"

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, cardVariants }
```

Only the `Card` definition and the final `export` line changed — `CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter` are copied verbatim from the current file.

- [ ] **Step 2: Point `DialogContent` at the same `cardVariants`**

Open `client/shared/ui/dialog.tsx`. Add the import (after the existing `cn` import):

```tsx
import { cn } from "@/shared/lib/cn"
import { cardVariants } from "@/shared/ui/card"
```

Replace the `DialogContent` className (currently one big string mixing surface look + positioning + animation) with `cardVariants({ surface: "modal" })` plus the remaining non-surface classes:

```tsx
const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        cardVariants({ surface: "modal" }),
        "fixed left-[50%] top-[50%] z-50 grid w-[calc(100%-2rem)] max-w-lg translate-x-[-50%] translate-y-[-50%] gap-3 p-4 duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:w-full sm:gap-4 sm:p-8",
        className
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className="absolute right-3 top-3 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground sm:right-4 sm:top-4">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
))
DialogContent.displayName = DialogPrimitive.Content.displayName
```

Nothing else in `dialog.tsx` changes.

- [ ] **Step 3: Type-check and lint**

Run: `cd client && npx tsc --noEmit -p .`
Expected: no output (no errors).

Run: `npx eslint shared/ui/card.tsx shared/ui/dialog.tsx`
Expected: no output (no errors).

- [ ] **Step 4: Run the full test suite (regression check — no test targets these files directly)**

Run: `npx vitest run`
Expected: all existing test files still pass (same count as before this task).

- [ ] **Step 5: Manual visual parity check**

Run: `npm run dev` (from `client/`), open the app in a browser.
- Visit `/profile` (or any page with a `Card`, e.g. the dashboard's threshold widget) — confirm it looks unchanged (bordered white/dark box, `shadow-sm`, no blur).
- Open any existing dialog (e.g. click "Delete account" on `/profile`, or delete an entry from the dashboard table) — confirm the modal still has its blurred backdrop, floating shadow, and rounded corners exactly as before.

If anything looks different, stop and re-check Step 1/2 — the two `cardVariants({ surface: ... })` calls must reproduce the exact original token sets (verify by diffing against this plan's Step 1/Step 2 snippets).

- [ ] **Step 6: Commit**

```bash
git add client/shared/ui/card.tsx client/shared/ui/dialog.tsx
git commit -m "refactor(client): unify Card and DialogContent surface styling via cva"
```

---

### Task 2: Extract `AuthDialog`, remove the duplicated wrapper

**Files:**
- Create: `client/features/auth-login/ui/AuthDialog.tsx`
- Modify: `client/features/auth-login/ui/AuthModalButton.tsx`
- Modify: `client/widgets/header/ui/Header.tsx`
- Modify: `client/features/auth-login/index.ts`

**Interfaces:**
- Consumes: `LoginRegisterCard` (existing, from `./LoginRegisterCard` — its public props don't change in this task).
- Produces: `AuthDialog` — `export function AuthDialog({ open, defaultTab, onOpenChange }: { open: boolean; defaultTab: 'login' | 'register'; onOpenChange: (open: boolean) => void }): JSX.Element`, exported from `client/features/auth-login/index.ts`.

- [ ] **Step 1: Create `AuthDialog.tsx`**

Create `client/features/auth-login/ui/AuthDialog.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { LoginRegisterCard } from './LoginRegisterCard';

interface Props {
  open: boolean;
  defaultTab: 'login' | 'register';
  onOpenChange: (open: boolean) => void;
}

export function AuthDialog({ open, defaultTab, onOpenChange }: Props) {
  const t = useTranslations('landing');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="sr-only">
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('subtitle')}</DialogDescription>
        </DialogHeader>
        <LoginRegisterCard defaultTab={defaultTab} />
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Rewire `AuthModalButton.tsx` to use it**

Replace `client/features/auth-login/ui/AuthModalButton.tsx` with:

```tsx
'use client';

import { useState, type ReactNode } from 'react';
import { Button, type ButtonProps } from '@/shared/ui/button';
import { AuthDialog } from './AuthDialog';

interface Props {
  defaultTab: 'login' | 'register';
  variant?: ButtonProps['variant'];
  size?: ButtonProps['size'];
  className?: string;
  children: ReactNode;
}

export function AuthModalButton({ defaultTab, variant, size, className, children }: Props) {
  const [open, setOpen] = useState<boolean>(false);

  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        {children}
      </Button>

      <AuthDialog open={open} defaultTab={defaultTab} onOpenChange={setOpen} />
    </>
  );
}
```

`useTranslations`, `Dialog`/`DialogContent`/`DialogHeader`/`DialogTitle`/`DialogDescription`, and the direct `LoginRegisterCard` import are gone — that markup now lives only in `AuthDialog`.

- [ ] **Step 3: Rewire `Header.tsx` to use it**

In `client/widgets/header/ui/Header.tsx`:

Change the import block (remove `Dialog`/`DialogContent`/`DialogHeader`/`DialogTitle`/`DialogDescription` and `LoginRegisterCard`, add `AuthDialog`):

```tsx
import { AuthDialog, AuthModalButton } from '@/features/auth-login';
```

(this replaces the current `import { AuthModalButton, LoginRegisterCard } from '@/features/auth-login';` and the separate `import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/shared/ui/dialog';`)

Remove the now-unused `const tLanding = useTranslations('landing');` line (line 25 in the current file) — it was only used inside the block being replaced.

Replace the bottom block:

```tsx
      {!user && (
        <Dialog
          open={mobileAuthTab !== null}
          onOpenChange={(open) => !open && setMobileAuthTab(null)}
        >
          <DialogContent className="max-w-md">
            <DialogHeader className="sr-only">
              <DialogTitle>{tLanding('title')}</DialogTitle>
              <DialogDescription>{tLanding('subtitle')}</DialogDescription>
            </DialogHeader>
            <LoginRegisterCard defaultTab={mobileAuthTab ?? 'login'} />
          </DialogContent>
        </Dialog>
      )}
```

with:

```tsx
      {!user && (
        <AuthDialog
          open={mobileAuthTab !== null}
          defaultTab={mobileAuthTab ?? 'login'}
          onOpenChange={(open) => !open && setMobileAuthTab(null)}
        />
      )}
```

- [ ] **Step 4: Update the public API**

In `client/features/auth-login/index.ts`, replace:

```ts
export { AuthModalButton } from './ui/AuthModalButton';
export { LoginRegisterCard } from './ui/LoginRegisterCard';
```

with:

```ts
export { AuthModalButton } from './ui/AuthModalButton';
export { AuthDialog } from './ui/AuthDialog';
```

(`LoginRegisterCard` is no longer imported from outside the `auth-login` slice — both remaining consumers, `AuthModalButton` and `AuthDialog`, are inside the slice and import it via the relative `./LoginRegisterCard` path already used today.)

- [ ] **Step 5: Type-check and lint**

Run: `cd client && npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/auth-login/ui/AuthDialog.tsx features/auth-login/ui/AuthModalButton.tsx features/auth-login/index.ts widgets/header/ui/Header.tsx`
Expected: no output.

- [ ] **Step 6: Run the full test suite**

Run: `npx vitest run`
Expected: all existing tests still pass.

- [ ] **Step 7: Manual check**

Run: `npm run dev`.
- Desktop width: click "Login"/"Register" in the header — modal opens with the right default tab, styled identically to before.
- Narrow the window below the `md` breakpoint (or use device toolbar): open the burger menu, tap "Login"/"Register" — modal opens with the right tab after the sheet closes.

- [ ] **Step 8: Commit**

```bash
git add client/features/auth-login/ui/AuthDialog.tsx client/features/auth-login/ui/AuthModalButton.tsx client/features/auth-login/index.ts client/widgets/header/ui/Header.tsx
git commit -m "refactor(client): extract AuthDialog to remove duplicated auth-modal wrapper"
```

---

### Task 3: Split `LoginRegisterCard.tsx` into a `model/` hook + two tab panels

**Files:**
- Create: `client/features/auth-login/model/useAuthTabs.ts`
- Create: `client/features/auth-login/model/useAuthTabs.test.ts`
- Create: `client/features/auth-login/ui/LoginTabPanel.tsx`
- Create: `client/features/auth-login/ui/RegisterTabPanel.tsx`
- Modify: `client/features/auth-login/ui/LoginRegisterCard.tsx`

**Interfaces:**
- Consumes: `useLoginMutation`/`useRegisterMutation` (existing, `./useLoginMutation` / `./useRegisterMutation`, unchanged), `getPostAuthRedirect` (existing, `./getPostAuthRedirect`, unchanged), `createLoginSchema`/`createRegisterSchema` and their `LoginFormInput`/`LoginFormOutput`/`RegisterFormInput`/`RegisterFormOutput` types (existing, `./schema`, unchanged), `getMe`/`meQueryKey`/`useMeQuery` (existing, `@/entities/user`, unchanged), `useRouter` (existing, `@/i18n/navigation`, unchanged).
- Produces:
  - `useAuthTabs(defaultTab: 'login' | 'register')` returning `{ tab: 'login' | 'register'; setTab: (tab: 'login' | 'register') => void; loginForm: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>; handleLogin: (data: LoginFormOutput) => Promise<void>; registerForm: UseFormReturn<RegisterFormInput, unknown, RegisterFormOutput>; handleRegister: (data: RegisterFormOutput) => Promise<void> }`, exported from `client/features/auth-login/model/useAuthTabs.ts`.
  - `LoginTabPanel` — `export function LoginTabPanel({ form, onSubmit }: { form: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>; onSubmit: (data: LoginFormOutput) => void })`.
  - `RegisterTabPanel` — `export function RegisterTabPanel({ form, onSubmit }: { form: UseFormReturn<RegisterFormInput, unknown, RegisterFormOutput>; onSubmit: (data: RegisterFormOutput) => void })`.

- [ ] **Step 1: Write the failing test for `useAuthTabs`**

Create `client/features/auth-login/model/useAuthTabs.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createElement, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useAuthTabs } from './useAuthTabs';
import * as userApi from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import { useLoginMutation } from './useLoginMutation';
import { useRegisterMutation } from './useRegisterMutation';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('@/entities/user', async () => {
  const actual = await vi.importActual<typeof userApi>('@/entities/user');
  return {
    ...actual,
    useMeQuery: vi.fn(),
    getMe: vi.fn(),
  };
});

vi.mock('@/i18n/navigation', () => ({
  useRouter: vi.fn(),
}));

vi.mock('./useLoginMutation', () => ({
  useLoginMutation: vi.fn(),
}));

vi.mock('./useRegisterMutation', () => ({
  useRegisterMutation: vi.fn(),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient();
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

const serverError = {
  isAxiosError: true,
  response: { status: 401, data: { message: 'Invalid credentials' } },
};

const networkError = {
  isAxiosError: true,
  message: 'Network Error',
  request: {},
};

describe('useAuthTabs', () => {
  const replace = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter).mockReturnValue({ replace } as any);
    vi.mocked(userApi.useMeQuery).mockReturnValue({ data: undefined, isPending: false } as any);
    vi.mocked(useRegisterMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);
    vi.mocked(useLoginMutation).mockReturnValue({ mutateAsync: vi.fn() } as any);
  });

  it('redirects to the post-auth route on successful login', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useLoginMutation).mockReturnValue({ mutateAsync } as any);
    vi.mocked(userApi.getMe).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      displayName: 'A',
      provider: 'local',
      onboardingCompleted: true,
    });

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    await act(async () => {
      await result.current.handleLogin({ email: 'a@b.com', password: 'secret1' });
    });

    expect(mutateAsync).toHaveBeenCalledWith({ email: 'a@b.com', password: 'secret1' });
    expect(replace).toHaveBeenCalledWith('/dashboard');
  });

  it('shows the server-error toast when login fails with a response', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(serverError);
    vi.mocked(useLoginMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    await act(async () => {
      await result.current.handleLogin({ email: 'a@b.com', password: 'wrong' });
    });

    expect(toast.error).toHaveBeenCalledWith(
      'loginError',
      expect.objectContaining({ description: expect.stringContaining('HTTP 401') }),
    );
  });

  it('shows the network-error toast when login fails with no response', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(networkError);
    vi.mocked(useLoginMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useAuthTabs('login'), { wrapper });
    await act(async () => {
      await result.current.handleLogin({ email: 'a@b.com', password: 'wrong' });
    });

    expect(toast.error).toHaveBeenCalledWith(
      'networkError',
      expect.objectContaining({ description: expect.stringContaining('no response') }),
    );
  });

  it('redirects to the post-auth route on successful registration', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useRegisterMutation).mockReturnValue({ mutateAsync } as any);
    vi.mocked(userApi.getMe).mockResolvedValue({
      id: 'u1',
      email: 'a@b.com',
      displayName: 'A',
      provider: 'local',
      onboardingCompleted: false,
    });

    const { result } = renderHook(() => useAuthTabs('register'), { wrapper });
    await act(async () => {
      await result.current.handleRegister({
        email: 'a@b.com',
        password: 'secret123',
        displayName: 'A',
      });
    });

    expect(mutateAsync).toHaveBeenCalledWith({
      email: 'a@b.com',
      password: 'secret123',
      displayName: 'A',
    });
    expect(replace).toHaveBeenCalledWith('/onboarding');
  });

  it('shows the server-error toast when registration fails with a response', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(serverError);
    vi.mocked(useRegisterMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useAuthTabs('register'), { wrapper });
    await act(async () => {
      await result.current.handleRegister({
        email: 'a@b.com',
        password: 'secret123',
        displayName: '',
      });
    });

    expect(toast.error).toHaveBeenCalledWith(
      'registerError',
      expect.objectContaining({ description: expect.stringContaining('HTTP 401') }),
    );
  });

  it('shows the network-error toast when registration fails with no response', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(networkError);
    vi.mocked(useRegisterMutation).mockReturnValue({ mutateAsync } as any);

    const { result } = renderHook(() => useAuthTabs('register'), { wrapper });
    await act(async () => {
      await result.current.handleRegister({
        email: 'a@b.com',
        password: 'secret123',
        displayName: '',
      });
    });

    expect(toast.error).toHaveBeenCalledWith(
      'networkError',
      expect.objectContaining({ description: expect.stringContaining('no response') }),
    );
  });

  it('redirects immediately if the user is already authenticated', () => {
    vi.mocked(userApi.useMeQuery).mockReturnValue({
      data: {
        id: 'u1',
        email: 'a@b.com',
        displayName: 'A',
        provider: 'local',
        onboardingCompleted: true,
      },
      isPending: false,
    } as any);

    renderHook(() => useAuthTabs('login'), { wrapper });

    expect(replace).toHaveBeenCalledWith('/dashboard');
  });
});
```

Note: `t('loginError')`/`t('networkError')`/etc. resolve to the raw key strings (`'loginError'`, `'networkError'`, `'registerError'`) because there is no `NextIntlClientProvider` in this test's `wrapper` — `useTranslations` falls back to returning the key itself when no messages are loaded. This mirrors how `useCustomBonuses.test.ts` already tests hook logic without wrapping it in an intl provider.

- [ ] **Step 2: Run it to verify it fails**

Run: `cd client && npx vitest run features/auth-login/model/useAuthTabs.test.ts`
Expected: FAIL — `useAuthTabs.ts` does not exist yet (module not found).

- [ ] **Step 3: Create `useAuthTabs.ts`**

Create `client/features/auth-login/model/useAuthTabs.ts`:

```ts
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { getMe, meQueryKey, useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import { useLoginMutation } from './useLoginMutation';
import { useRegisterMutation } from './useRegisterMutation';
import { getPostAuthRedirect } from './getPostAuthRedirect';
import {
  createLoginSchema,
  createRegisterSchema,
  type LoginFormInput,
  type LoginFormOutput,
  type RegisterFormInput,
  type RegisterFormOutput,
} from './schema';

// TEMPORARY diagnostic detail — no devtools access on the reporting device
// (iOS Safari), so surface the real failure as the toast's description
// instead of guessing. Remove once the iOS auth issue is confirmed fixed.
function debugDetail(err: unknown): string {
  if (isAxiosError(err)) {
    if (err.response) {
      return `HTTP ${err.response.status}: ${JSON.stringify(err.response.data)}`;
    }
    if (err.request) {
      return `no response (network/CORS): ${err.message}`;
    }
    return `request setup error: ${err.message}`;
  }
  return err instanceof Error ? err.message : String(err);
}

// A request that never got a response at all (offline, CORS block, DNS
// failure, timeout) is a distinct, more actionable case for the user than a
// server-returned error (wrong password, duplicate email) — worth its own
// message instead of collapsing both into one generic "couldn't log in".
function isNetworkError(err: unknown): boolean {
  return isAxiosError(err) && !err.response;
}

interface UseAuthTabsResult {
  tab: 'login' | 'register';
  setTab: (tab: 'login' | 'register') => void;
  loginForm: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>;
  handleLogin: (data: LoginFormOutput) => Promise<void>;
  registerForm: UseFormReturn<RegisterFormInput, unknown, RegisterFormOutput>;
  handleRegister: (data: RegisterFormOutput) => Promise<void>;
}

export function useAuthTabs(defaultTab: 'login' | 'register'): UseAuthTabsResult {
  const t = useTranslations('landing');
  const tv = useTranslations('validation');
  const { data: user, isPending: loading } = useMeQuery();
  const router = useRouter();
  const queryClient = useQueryClient();
  const loginMutation = useLoginMutation();
  const registerMutation = useRegisterMutation();

  const [tab, setTab] = useState<'login' | 'register'>(defaultTab);

  useEffect(() => {
    if (!loading && user) {
      router.replace(getPostAuthRedirect(user));
    }
  }, [loading, user, router]);

  const loginSchema = useMemo(() => createLoginSchema(tv), [tv]);
  const loginForm = useForm<LoginFormInput, unknown, LoginFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleLogin = useCallback(
    async (data: LoginFormOutput) => {
      try {
        await loginMutation.mutateAsync({ email: data.email, password: data.password });
        const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
        router.replace(getPostAuthRedirect(me));
      } catch (err) {
        toast.error(isNetworkError(err) ? t('networkError') : t('loginError'), {
          description: debugDetail(err),
        });
      }
    },
    [loginMutation, queryClient, router, t],
  );

  const registerSchema = useMemo(() => createRegisterSchema(tv), [tv]);
  const registerForm = useForm<RegisterFormInput, unknown, RegisterFormOutput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', displayName: '' },
  });

  const handleRegister = useCallback(
    async (data: RegisterFormOutput) => {
      try {
        await registerMutation.mutateAsync({
          email: data.email,
          password: data.password,
          displayName: data.displayName || undefined,
        });
        const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
        router.replace(getPostAuthRedirect(me));
      } catch (err) {
        toast.error(isNetworkError(err) ? t('networkError') : t('registerError'), {
          description: debugDetail(err),
        });
      }
    },
    [registerMutation, queryClient, router, t],
  );

  return { tab, setTab, loginForm, handleLogin, registerForm, handleRegister };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run features/auth-login/model/useAuthTabs.test.ts`
Expected: PASS (7 tests).

- [ ] **Step 5: Create `LoginTabPanel.tsx`**

Create `client/features/auth-login/ui/LoginTabPanel.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { PasswordInput } from '@/shared/ui/password-input';
import { TabsContent } from '@/shared/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { OAuthButtons } from './OAuthButtons';
import type { LoginFormInput, LoginFormOutput } from '../model/schema';

interface Props {
  form: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>;
  onSubmit: (data: LoginFormOutput) => void;
}

export function LoginTabPanel({ form, onSubmit }: Props) {
  const t = useTranslations('landing');

  return (
    <TabsContent value="login" className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input type="email" placeholder={t('emailPlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('password')}</FormLabel>
                <FormControl>
                  <PasswordInput {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            variant="default"
            size="lg"
            className="w-full"
            disabled={form.formState.isSubmitting}
          >
            {t('loginButton')}
          </Button>
        </form>
      </Form>
      <OAuthButtons />
    </TabsContent>
  );
}
```

- [ ] **Step 6: Create `RegisterTabPanel.tsx`**

Create `client/features/auth-login/ui/RegisterTabPanel.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import type { UseFormReturn } from 'react-hook-form';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { PasswordInput } from '@/shared/ui/password-input';
import { TabsContent } from '@/shared/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { OAuthButtons } from './OAuthButtons';
import type { RegisterFormInput, RegisterFormOutput } from '../model/schema';

interface Props {
  form: UseFormReturn<RegisterFormInput, unknown, RegisterFormOutput>;
  onSubmit: (data: RegisterFormOutput) => void;
}

export function RegisterTabPanel({ form, onSubmit }: Props) {
  const t = useTranslations('landing');

  return (
    <TabsContent value="register" className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('email')}</FormLabel>
                <FormControl>
                  <Input type="email" placeholder={t('emailPlaceholder')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('password')}</FormLabel>
                <FormControl>
                  <PasswordInput {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="displayName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('displayName')}</FormLabel>
                <FormControl>
                  <Input type="text" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            variant="default"
            size="lg"
            className="w-full"
            disabled={form.formState.isSubmitting}
          >
            {t('registerButton')}
          </Button>
        </form>
      </Form>
      <OAuthButtons />
    </TabsContent>
  );
}
```

- [ ] **Step 7: Shrink `LoginRegisterCard.tsx` to a thin composition**

Replace `client/features/auth-login/ui/LoginRegisterCard.tsx` with:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { useAuthTabs } from '../model/useAuthTabs';
import { LoginTabPanel } from './LoginTabPanel';
import { RegisterTabPanel } from './RegisterTabPanel';

interface Props {
  defaultTab: 'login' | 'register';
}

export function LoginRegisterCard({ defaultTab }: Props) {
  const t = useTranslations('landing');
  const { tab, setTab, loginForm, handleLogin, registerForm, handleRegister } =
    useAuthTabs(defaultTab);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {tab === 'login' ? t('welcomeBackTitle') : t('createAccountTitle')}
        </h2>
        <p className="mt-1 text-muted-foreground">
          {tab === 'login' ? t('welcomeBackSubtitle') : t('createAccountSubtitle')}
        </p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'register')}>
        <TabsList className="relative grid w-full grid-cols-2">
          <motion.span
            className="absolute inset-y-1.5 left-1.5 z-0 w-[calc(50%-6px)] rounded-sm bg-background shadow-sm dark:bg-white/10"
            animate={{ x: tab === 'login' ? '0%' : '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          />
          <TabsTrigger
            value="login"
            className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
          >
            {t('loginTab')}
          </TabsTrigger>
          <TabsTrigger
            value="register"
            className="relative z-10 data-[state=active]:bg-transparent data-[state=active]:shadow-none"
          >
            {t('registerTab')}
          </TabsTrigger>
        </TabsList>

        <LoginTabPanel form={loginForm} onSubmit={handleLogin} />
        <RegisterTabPanel form={registerForm} onSubmit={handleRegister} />
      </Tabs>
    </div>
  );
}
```

- [ ] **Step 8: Type-check and lint**

Run: `cd client && npx tsc --noEmit -p .`
Expected: no output.

Run: `npx eslint features/auth-login`
Expected: no output.

- [ ] **Step 9: Run the full test suite**

Run: `npx vitest run`
Expected: all previous tests pass, plus the new 7 `useAuthTabs` tests (total test count = previous total + 7).

- [ ] **Step 10: Manual check**

Run: `npm run dev`.
- Open the login modal, submit with a wrong password — confirm the error toast still appears with the same wording as before.
- Register a throwaway account — confirm redirect to `/onboarding` still happens.
- Switch between Login/Register tabs — confirm the sliding tab indicator animation is unchanged.

- [ ] **Step 11: Commit**

```bash
git add client/features/auth-login/model/useAuthTabs.ts client/features/auth-login/model/useAuthTabs.test.ts client/features/auth-login/ui/LoginTabPanel.tsx client/features/auth-login/ui/RegisterTabPanel.tsx client/features/auth-login/ui/LoginRegisterCard.tsx
git commit -m "refactor(client): extract useAuthTabs hook and split LoginRegisterCard into tab panels"
```
