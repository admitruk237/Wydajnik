# OnboardingWizard refactor: extract logic, split into per-step components

## Motivation

`features/onboarding/ui/OnboardingWizard.tsx` is 679 lines: two full react-hook-form instances (one per employment-type track), two `useFieldArray`s, a query + prefill effect, six handler functions, and an 11-branch step-rendering tree, all inside one component. This is the most severe instance of the pattern already fixed twice this session (`LoginRegisterCard`, `EntryForm`) — business logic living in a UI component (`features.md`), far past the ~120-line guidance (`components.md`).

It also has hardcoded default threshold rows (`{minValue: '0', maxValue: '145.99', rate: '28'}` etc., for both the `zlecenie` thresholds and the `umowa_o_prace` akord thresholds) written directly inside `useForm({ defaultValues })` — domain config that belongs in `model/constants.ts`, not inline in the component.

## File changes

- **Create `model/useOnboardingWizard.ts`** — owns `step`/`submitting`/`employmentType`/`hasPriorWork` state, `TOTAL_STEPS`, both `useForm` instances (`form` for zlecenie, `contractForm` for umowa_o_prace) with their `useFieldArray`s, the watched fields (`productivityMeasure`, `paymentType`, `nightBonusEnabled`, `housingBonusEnabled`), `contractSettingsQuery` + its prefill effect, and every handler (`next`, `back`, `addThreshold`/`removeThreshold`, `addAkordThreshold`/`removeAkordThreshold`, `onValid`, `onValidContract`). Returns everything the UI needs.
- **Create `model/constants.ts`** — `DEFAULT_THRESHOLDS` and `DEFAULT_AKORD_THRESHOLDS`, moved verbatim out of the two `useForm` calls. `MAX_THRESHOLDS` stays where it already lives (`model/schema.ts` — out of scope, not part of this refactor).
- **Create one `ui/` component per wizard step** (mirrors the `EntryDateField`/`SuspiciousValueDialog` split from the `EntryForm` refactor — this is the standard shape for a step wizard, and each step is genuinely one independent visual block, unlike the FormFields left inline in `EntryForm`):
  - `EmploymentTypeStep.tsx` — step 1, shared by both tracks (the two toggle buttons).
  - `MonthlySalaryStep.tsx`, `PersonalInfoStep.tsx`, `AkordThresholdsStep.tsx` — `umowa_o_prace` steps 2-4.
  - `MeasureStep.tsx`, `PaymentTypeStep.tsx`, `NightBonusStep.tsx`, `HousingBonusStep.tsx`, `ThresholdsStep.tsx` — `zlecenie` steps 2-6.
  - `PriorWorkStep.tsx` — the shared final step (prior-work Y/N + `SummaryEntryForm`).
  - `WizardFooter.tsx` — the back/continue/finish button row.
- **Modify `ui/OnboardingWizard.tsx`** — shrinks to: call `useOnboardingWizard()`, wrap the two `<Form>` providers, and render whichever step component matches the current `step`/`employmentType`, plus `WizardFooter`. Target well under 120 lines.

No visual or behavioral change intended — pure code-organization refactor, same as the two prior ones this session.

## Step-to-component mapping (exact, from the current file)

| Step condition | New component | Fields/content |
|---|---|---|
| `step === 1` | `EmploymentTypeStep` | employmentType toggle buttons |
| `employmentType === 'umowa_o_prace' && step === 2` | `MonthlySalaryStep` | `monthlySalary`, `minimumWage` |
| `employmentType === 'umowa_o_prace' && step === 3` | `PersonalInfoStep` | `isUnder26`, `ppkEnabled` switches |
| `employmentType === 'umowa_o_prace' && step === 4` | `AkordThresholdsStep` | `ThresholdsFieldArray` (akord) |
| `employmentType === 'zlecenie' && step === 2` | `MeasureStep` | productivityMeasure toggle |
| `employmentType === 'zlecenie' && step === 3` | `PaymentStep` | paymentType toggle |
| `employmentType === 'zlecenie' && step === 4` | `NightBonusStep` | nightBonus switch + rate field |
| `employmentType === 'zlecenie' && step === 5` | `HousingBonusStep` | housingBonus switch + amount field |
| `employmentType === 'zlecenie' && step === 6` | `ThresholdsStep` | `ThresholdsFieldArray` (plain) |
| `step === TOTAL_STEPS` | `PriorWorkStep` | prior-work Y/N + `SummaryEntryForm` |
| (always, bottom) | `WizardFooter` | back/continue/finish |

The `<Form {...contractForm}>` wrapper currently surrounds only the three `umowa_o_prace` steps (2-4) in the original — the three contract-step components must each be rendered inside that same wrapper (or each wraps itself; decided in the plan) so `FormField`/`useFormContext` keep working.

## Out of scope

- `model/schema.ts` (validation schemas, `MAX_THRESHOLDS`, `computeNextThresholdRow`) — unchanged, already shared with `ProfileForm.tsx`.
- `ThresholdsFieldArray.tsx` — unchanged, already its own component.
- `ProfileForm.tsx` — separate, similar-shaped refactor, planned as a follow-up after this one.
- No change to onboarding translation keys or copy.
