# ProfileForm refactor: extract logic, split into sections

## Motivation

`features/profile-form/ui/ProfileForm.tsx` is 582 lines: two full react-hook-form instances (zlecenie settings and umowa_o_prace contract settings), two `useFieldArray`s, two queries with prefill effects, four handler functions, and a large conditionally-rendered JSX tree — the third instance this session of the pattern already fixed in `LoginRegisterCard` and `OnboardingWizard`.

Unlike `OnboardingWizard`, this is not a step wizard — every relevant section renders at once, gated only by `employmentType`. The split is therefore by section, not by step, but follows the same granularity already established for `OnboardingWizard`'s step components (one focused component per field group) for consistency across the codebase.

One additional inline side-effect worth calling out: the employment-type toggle buttons currently call `updateSettingsMutation.mutate({ employmentType: ... })` directly inside their `onClick` in JSX — that mutation call is business logic and moves into the hook like everything else.

## File changes

- **Create `model/useProfileForm.ts`** — owns both `useForm` instances (`form` for zlecenie, `contractForm` for the contract track) with their `useFieldArray`s, `settingsQuery`/`contractSettingsQuery` and their two prefill effects, the watched fields (`productivityMeasure`, `paymentType`, `nightBonusEnabled`, `housingBonusEnabled`), `employmentType` (derived from `settingsQuery.data`), `handleEmploymentTypeChange`, `addThreshold`/`removeThreshold`/`addAkordThreshold`/`removeAkordThreshold`, and `onValid`/`onValidContract`. Returns everything the UI needs, plus `isLoading` (`settingsQuery.isPending`).
- **Create one `ui/` component per section:**
  - `AccountSection.tsx` — email/displayName/provider read-only rows.
  - `EmploymentTypeToggle.tsx` — the zlecenie/umowa_o_prace switch buttons.
  - `MeasureField.tsx`, `PaymentField.tsx`, `NightBonusField.tsx`, `HousingBonusField.tsx`, `ThresholdsField.tsx` — the zlecenie track fields.
  - `SalaryFields.tsx`, `PersonalInfoField.tsx`, `AkordThresholdsField.tsx` — the umowa_o_prace track fields.
  - `DangerZoneSection.tsx` — wraps `DeleteAccountDialog`.
- **Modify `ui/ProfileForm.tsx`** — shrinks to: the loading guard, then compose `AccountSection`, the inline language `Card` (kept inline — a single 6-line wrapper around `LanguageSwitcher`, not worth its own file), the settings `Card` (`EmploymentTypeToggle` + either the five zlecenie field components or the three contract field components, inside the appropriate form's `<Form>` provider), `CustomBonusesSection` (already its own component, untouched), and `DangerZoneSection`. Target ~100-120 lines.

These new field components are **not** shared with `OnboardingWizard`'s step components of similar name (`MeasureStep` etc.) — the onboarding versions render inside their own `CardHeader`/`CardTitle`/`CardDescription` (one step = one card), while `ProfileForm`'s fields render inline inside one shared settings `Card` with a plain `Label`, no per-field header. The JSX shapes genuinely differ; forcing a shared component would need a header/no-header variant flag for no real benefit.

No visual or behavioral change intended — pure code-organization refactor, same as the two prior ones this session.

## Out of scope

- `CustomBonusesSection.tsx` — already its own component, unchanged.
- `model/schema.ts` in `features/onboarding` (shared validation schemas, `computeNextThresholdRow`, `MAX_THRESHOLDS`) — unchanged, still imported cross-feature via `@/features/onboarding`'s public `index.ts`.
- `DeleteAccountDialog.tsx`, `LanguageSwitcher.tsx` — unchanged, already their own components.
- No change to profile translation keys or copy.
