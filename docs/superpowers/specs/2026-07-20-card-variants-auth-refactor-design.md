# Card variants + auth-login modal refactor

## Motivation

`LoginRegisterCard.tsx` (265 lines) mixes business logic (login/register mutations, redirect effect, error-message helpers) with a large two-tab UI, violating `components.md`'s ~120-line guidance and `features.md`'s "logic lives in `model/`, not JSX" rule.

Separately, the auth modal's wrapper markup (`<Dialog><DialogContent className="max-w-md"><DialogHeader className="sr-only">...`) is duplicated verbatim in two call sites — `AuthModalButton.tsx` (desktop) and `Header.tsx` (mobile sheet) — instead of being a single reusable component, unlike every other feature-modal in the app (`EntryDialog` wraps `EntryForm`, `SummaryDialog` wraps `SummaryEntryForm`).

While investigating, we also found `shared/ui/card.tsx` (`Card`) and `shared/ui/dialog.tsx` (`DialogContent`) independently hand-roll two different "white rounded surface" looks (`bg-card`/`shadow-sm` vs `bg-background`/`shadow-lg`/`backdrop-blur-md`/`dark:bg-qf-bg/90`) even though every page-level block (`ThresholdWidget`, `BufferWidget`, `MonthTableSection`, `EarningsChart`, `ProfileForm` sections, `OnboardingWizard`) already consistently reuses the same `Card` primitive. There is no single source of truth for "what does a surface look like in this app."

## Scope

Three related changes, done together because the second and third depend on getting the first right:

1. Unify the "surface" look behind one `cva` definition in `Card`, consumed by both `Card` and `DialogContent`.
2. Extract the duplicated auth-modal wrapper into one `AuthDialog` component.
3. Split `LoginRegisterCard.tsx` into a `model/` hook + two focused tab-panel components.

No visual change is intended anywhere — this is a code-organization refactor. Modals keep their current blurred/floating look; page cards keep their current flat look.

## 1. `cardVariants` in `shared/ui/card.tsx`

```ts
import { cva, type VariantProps } from 'class-variance-authority';

const cardVariants = cva('rounded-lg border', {
  variants: {
    surface: {
      page: 'bg-card text-card-foreground shadow-sm',
      modal: 'bg-background border-border/50 shadow-lg backdrop-blur-md dark:bg-qf-bg/90',
    },
  },
  defaultVariants: { surface: 'page' },
});
```

`Card` gains `VariantProps<typeof cardVariants>` on its props and passes `surface` through `cardVariants({ surface, className })` via `cn()`. Every existing `<Card>` call site is unaffected (default `surface: 'page'` reproduces today's classes exactly).

`shared/ui/dialog.tsx` imports `cardVariants` from `@/shared/ui/card` and builds `DialogContent`'s className as `cn(cardVariants({ surface: 'modal' }), '<dialog-specific classes: fixed/translate/grid/gap/padding/animation>', className)`. The surface look (background/border/shadow/blur) comes from the shared function; positioning, sizing, and open/close animation stay local to `DialogContent` since those are dialog concerns, not card concerns.

**Testing:** no new unit test — this is a pure class-string refactor. Verified by visual smoke-check (dashboard cards + an existing dialog, e.g. delete-entry confirm) after the change, confirming pixel-identical output.

## 2. `AuthDialog` (`features/auth-login/ui/AuthDialog.tsx`)

```tsx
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

`AuthModalButton.tsx` and `Header.tsx` both replace their inline `Dialog`/`DialogContent`/`DialogHeader` block with `<AuthDialog open={...} defaultTab={...} onOpenChange={...} />`. Sizing (`max-w-md`) and the screen-reader-only header live inside `AuthDialog` itself — callers never pass a `className` or override its look, matching `components.md`'s "styling lives in the root component" rule.

`AuthModalButton.tsx` keeps its own `open` state (it owns the trigger button) and passes it down; `Header.tsx` keeps its own `mobileAuthTab` state the same way. Neither gains new responsibilities beyond wiring existing state into the new component.

## 3. Split `LoginRegisterCard.tsx`

**`features/auth-login/model/useAuthTabs.ts`** — new hook, holds:
- `tab` / `setTab` state (seeded from `defaultTab` prop)
- the redirect-if-already-logged-in `useEffect` (`useMeQuery` + `router.replace(getPostAuthRedirect(...))`)
- both react-hook-form instances (`loginForm`, `registerForm`) with their zod resolvers
- `handleLogin` / `handleRegister` submit handlers (mutation calls, `fetchQuery(meQueryKey)`, redirect, error toast)
- `debugDetail` / `isNetworkError` helpers (moved as module-private functions in the same file — they're pure and only used by the error-toast logic)

Returns everything the UI needs: `{ tab, setTab, loginForm, handleLogin, registerForm, handleRegister }`.

**`features/auth-login/ui/LoginTabPanel.tsx`** — props: `{ form: UseFormReturn<LoginFormInput, unknown, LoginFormOutput>; onSubmit: (data: LoginFormOutput) => void }`. Renders the login `Form`/email/password fields, submit button, `OAuthButtons`. ~55 lines.

**`features/auth-login/ui/RegisterTabPanel.tsx`** — same shape for register (adds `displayName` field). ~65 lines.

**`LoginRegisterCard.tsx`** shrinks to: the heading (`welcomeBackTitle`/`createAccountTitle` switch), `Tabs`/`TabsList`/animated indicator, and two `TabsContent` blocks each rendering their panel component with props from `useAuthTabs()`. ~90 lines, no business logic, no forms defined inline.

**Testing:** `useAuthTabs` is a hook with real branching logic (redirect effect, two submit paths, network-vs-server error split) — add `features/auth-login/model/useAuthTabs.test.ts` via `renderHook` (mocking `@/entities/user`, the login/register mutations, and `next/navigation`/`useRouter`), covering: successful login redirects, failed login shows server-error toast, network error (no `response`) shows network-error toast, same three cases for register. This is new test coverage the current component has none of, since logic wasn't previously isolated enough to test without full DOM rendering.

## Out of scope

- No change to `AuthModalButton.tsx`'s own trigger-button rendering beyond swapping in `AuthDialog`.
- No change to `OAuthButtons.tsx`.
- No visual/behavioral change to any existing `Card` or `Dialog` consumer elsewhere in the app.
