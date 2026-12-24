# EntryForm refactor: extract logic, split component

## Motivation

`features/entry-form/ui/EntryForm.tsx` is 340 lines and holds all of its business logic directly in the component: five pieces of `useState`, two `useEffect`s, the react-hook-form setup, the upsert-mutation save flow, and the suspicious-value confirmation flow — none of it in `model/`, violating `features.md`'s "logic lives in model/, not JSX" and `components.md`'s ~120-line guidance. Two pure helper functions (`formatTimeInput`, `defaultDate`) also live at module scope in this `ui/` file instead of `model/`, and `defaultDate` is only there because `index.ts` re-exports it from there — it has nothing to do with rendering.

This mirrors the `LoginRegisterCard` refactor already done this session (see `2026-07-20-card-variants-auth-refactor-design.md`) — same problem, same fix shape.

## Do the two `useEffect`s go away?

No — both are justified and should stay as-is:

1. **Prefill effect** (syncs `monthQuery.data` into the form when the date changes or data arrives). React Hook Form's `values` option exists specifically to replace "effect + `reset()` on query data" — but it unconditionally re-syncs whenever the value changes. This effect has a deliberate exception `values` can't express: when switching to a date with no existing entry, leave whatever the user already typed alone (`hasPrefilledOnce` ref), unless it's the very first render. `values` would stomp on that.
2. **Diff-recompute effect** (added earlier this session to fix the "doesn't subtract the running total" bug) — pushes a value computed from `counterValue` + `monthQuery.data` into the `totalValue` field via `setValue`. This is react-hook-form's own documented pattern for a field computed from other fields; doing it without an effect would require manually tracking whether the user has since overridden the computed value by hand, which is more state, not less.

Both patterns already exist elsewhere in this codebase (`ProfileForm.tsx`, `OnboardingWizard.tsx` use the same "effect + `form.reset` on query data" shape) — this isn't a EntryForm-specific problem.

## File changes

- **Create `model/useEntryForm.ts`** — owns all state, both effects, and every handler (`handleDateSelect`, `handleFutureDateClick`, `handleCounterValueChange`, `onValid`, `performSave`, `handleCancelSuspiciousValue`, `handleConfirmSuspiciousValue`). Takes `(initialDate: string, onSaved: () => void)`, returns everything the UI needs.
- **Create `model/formatTimeInput.ts`** (+ test) — the `HH:MM` masking helper, currently a module-level function in the `ui/` file. Pure, easy to test in isolation (mirrors `counterDiff.ts` already living here with its own test).
- **Create `model/defaultDate.ts`** (+ test, moved verbatim from `ui/EntryForm.test.tsx`) — the "yesterday" helper used by `widgets/dashboard`. Delete `ui/EntryForm.test.tsx` once its only content (the `defaultDate` tests) has moved.
- **Create `ui/EntryDateField.tsx`** — the Label+Popover+Calendar block. Pure presentational props (`date`, `open`, `onOpenChange`, `onDateSelect`, `onDisabledSelect`); `isFutureDate` stays local to this file (trivial, single-use).
- **Create `ui/SuspiciousValueDialog.tsx`** — the confirmation dialog, same shape as `widgets/month-table/ui/DeleteEntryDialog.tsx` (props: `value: EntryFormOutput | null`, `onCancel`, `onConfirm`).
- **Create `model/useEntryForm.test.ts`** — `renderHook` coverage (this hook's first tests), mocking `@/entities/entry` (`useMonthQuery`, `useUpsertEntryMutation`) and `sonner`/`next-intl` the same way `useAuthTabs.test.ts` does. Covers: prefilling an existing day, recomputing the diff once month data loads, saving a normal value directly, routing an implausible value through the confirm dialog, confirming, and cancelling.
- **Modify `ui/EntryForm.tsx`** — shrinks to a thin composition: call `useEntryForm()`, render `EntryDateField`, the counter input, the three `FormField`s (totalValue/startTime/endTime — left inline, they're simple and specific to this one form, same as `LoginTabPanel` didn't split further), the submit button, and `SuspiciousValueDialog`. Target ~110-120 lines.
- **Modify `index.ts`** — `export { defaultDate } from './model/defaultDate';` instead of re-exporting it from `./ui/EntryForm`.

No visual or behavioral change intended — this is a pure code-organization refactor, same as the auth-modal one.

## Out of scope

- The `totalValue`/`startTime`/`endTime` `FormField` blocks stay inline in `EntryForm.tsx` (not further split into their own components).
- No change to `counterDiff.ts`, `schema.ts`, or `constants.ts`.
- No change to how `EntryDialog` (the widget wrapping this form) works.
