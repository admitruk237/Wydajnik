# Code Review — Wydajnik

> Real stack: Next.js 14 (App Router) + React 18, TanStack Query 5, react-hook-form 7 + zod 4, next-intl 3, Tailwind 4, framer-motion 11, recharts 2 (client); NestJS + TypeORM (server). Zustand заявлений у правилах, але жодного стора в коді немає — весь стан живе в TanStack Query (це добре, правила варто оновити).

## Summary

Архітектура FSD загалом дотримана, API-шар (TanStack Query, query keys, axios instance) зразковий, кольори повністю на семантичних токенах. Головні проблеми: **масове дублювання між `OnboardingWizard` (905 рядків) і `ProfileForm` (811 рядків)** — однакові zod-схеми, логіка порогів і FormField-блоки скопійовані; **6× `zodResolver(schema) as any`** у формах; схеми створюються в тілі компонентів (перестворюються на кожен рендер); магічні числа/рядки (ліміт 12 порогів ×6, "PLN" ×6, 0.2/1.5/2.0 у розрахунках на сервері). ESLint-конфіга немає ніде — правила `no-console`/`exhaustive-deps` фактично не інфорсяться.

## Rules compliance

| Rule file | Applies to | Verdict | Notes |
|---|---|---|---|
| `.claude/rules/app.md` | client/app/** | ✅ PASS | Сторінки тонкі; guard-логіка дублюється ×4 (див. #4) |
| `.claude/rules/widgets.md` | client/widgets/** | ✅ PASS | — |
| `.claude/rules/features.md` | client/features/** | ❌ FAIL | zod-схеми та бізнес-логіка в UI-компонентах, не в `model/` (#2, #3) |
| `.claude/rules/entities.md` | client/entities/** | ❌ FAIL | `entities/entry/model/types.ts:1` імпортує `@/entities/settings` (#12) |
| `.claude/rules/shared.md` | client/shared/** | ✅ PASS | `formatCurrency` хардкодить "PLN" (#6) — межовий випадок |
| `.claude/rules/components.md` | client/**/*.tsx | ❌ FAIL | Ліміт ~120 рядків: OnboardingWizard 905, ProfileForm 811, EntryForm 324, LoginRegisterCard 265 (#1, #3) |
| `.claude/rules/api.md` | client/**/api/** | ❌ FAIL | `useDeleteEntryMutation.ts:9` — літерал `['entries']` замість константи (#7); `CustomBonusesSection` валідує вручну замість RHF+zod (#9) |
| `.claude/rules/naming.md` | client + server | ✅ PASS | Дрібниці: `toggleTheme` → `handleThemeToggle` (ThemeToggle.tsx:18) |
| `.claude/rules/code-quality.md` | client + server | ❌ FAIL | `as any` ×6 у клієнті (#2), `any` ×5 у entries.service (#10), магічні числа (#5, #11, #13) |
| `.claude/rules/pitfalls.md` | client/** | ❌ FAIL | `LoginRegisterCard.tsx:27` імпорт із власного барела `'../index'` (#14) |
| `.claude/rules/nest-module.md` | server/src/** | ❌ FAIL | Магічні числа 0.2 / 1.5 / 2.0 у calculation.service (#11); дубльований діапазон місяця (#13) |
| `.claude/rules/nest-common.md` | server/src/common/** | ✅ PASS | — |
| `.claude/rules/testing.md` | tests | ✅ PASS | 88 тестів, усі зелені |
| `.claude/rules/git.md` | ** | ✅ PASS | Conventional Commits дотримано |

## Issues

1. **DRY (критично)**: `features/onboarding/ui/OnboardingWizard.tsx:65-146` + `features/profile-form/ui/ProfileForm.tsx:57-136` — ідентичні zod-схеми (threshold, settings, contract), `addThreshold`/`removeThreshold`/akord-логіка та FormField-триплети скопійовані (~350 дубльованих рядків).
2. **TypeScript**: `zodResolver(schema) as any` ×6 — EntryForm.tsx:75, OnboardingWizard.tsx:152,182, SummaryEntryForm.tsx:37, ProfileForm.tsx:142,163; плюс каст `raw as unknown as FormOutput` у кожному submit.
3. **State/perf**: zod-схеми будуються в тілі компонентів (LoginRegisterCard.tsx:75-105, OnboardingWizard.tsx:65-146, ProfileForm.tsx:57-136) — новий об'єкт схеми та резолвера на кожен рендер; правило вимагає `model/schema.ts`.
4. **DRY**: auth-guard `useEffect` (redirect за `user`/`onboardingCompleted`) скопійований ×4 — dashboard/page.tsx:47-56, profile/page.tsx:14-23, onboarding/page.tsx:12-21, LandingPage.tsx:15-19.
5. **Hardcode**: ліміт порогів `12` повторюється ×6 (OnboardingWizard.tsx:229,264,571,827; ProfileForm.tsx:234,258,618,772) — немає константи `MAX_THRESHOLDS`.
6. **Hardcode**: суфікс `"PLN"` ×5 у ThresholdWidget.tsx:140-190 + `formatCurrency` (shared/lib/format.ts:2), хоча `settings.currency` існує.
7. **Hardcode**: `queryKey: ['entries']` літерал у useDeleteEntryMutation.ts:9 — має бути експортований префікс поруч із `entriesQueryKey`.
8. **Дублювання доменних констант**: `SUSPICIOUS_DAILY_POINTS = 3000` (entities/entry/model/productivity-level.ts:3) і `IMPLAUSIBLE_DAILY_POINTS = 3500` (features/entry-form/model/constants.ts:14) — два майже однакові пороги "підозрілого" значення в різних слайсах.
9. **Forms**: CustomBonusesSection.tsx:22-36 валідує вручну (`Number.isFinite`, trim) — api.md вимагає RHF + zod.
10. **TypeScript (server)**: entries.service.ts:31 `toCalcSettings(s: any)`, :38/:55 `(t: any)`, :183/:206 `{ id: userId } as any`.
11. **Hardcode (server)**: calculation.service.ts:223,227-229,259-263 — магічні `0.2` (нічний % від мінімалки), `1.5`/`2.0` (овертайм-множники); `hourlyRate`/`nightRate` обчислюються двічі.
12. **FSD**: entities/entry/model/types.ts:1 — імпорт типів із `@/entities/settings` (заборонений cross-entity імпорт).
13. **DRY (server)**: діапазон дат місяця (start/end) обчислюється двічі — entries.service.ts:83-86 і :218-221.
14. **Imports**: LoginRegisterCard.tsx:27 імпортує `useLoginMutation` та ін. з `'../index'` (власний барел) замість `'../model/...'`.
15. **Dead code**: поле `level` у формах порогів + `setTimeout(..., 0)`-переіндексація ×4 (OnboardingWizard.tsx:242,279; ProfileForm.tsx:248,271) — рівні все одно перезаписуються `i + 1` при сабміті, а UI показує `index + 1`.
16. **Types**: entities/settings/model/types.ts:25 — `interface UpdateSettingsDto extends Partial<UserSettings> {}` → `type`.
17. **Types**: LanguageSwitcher.tsx:14 — `Record<string, string>` для відомої юніон-множини → `Record<AppLocale, string>`.
18. **i18n hardcode**: неперекладені aria-label/plaсeholder: dashboard/page.tsx:156,166 ("Previous/Next month"), ThemeToggle.tsx:69 ("Toggle theme"), LanguageSwitcher.tsx:33 ("Language"), EntryForm.tsx:255,277 (плейсхолдери "17:00"/"03:00" — ок як приклад формату, але краще в константу).
19. **Perf**: EarningsChart.tsx:52-61 — `chartConfig` перестворюється щорендеру і йде в контекст `ChartContainer`; загорнути в `useMemo`.
20. **Tooling**: ESLint-конфіга немає ні в client/, ні в server/, ні в корені — `npm run lint` не налаштований, eslint-disable коментарі в коді посилаються на правила, які ніколи не запускаються.
21. **Note (прийнятно)**: OAuthButtons.tsx:11-24 — hex-кольори брендового логотипа Google; лишити як виняток.

## Recommendations

### 1) Спільна модель порогів для onboarding + profile
`#PR:` refactor(client): extract shared thresholds form model from onboarding/profile
`#CODE:`
```ts
// features/onboarding/model/schema.ts (новий файл; profile-form імпортує через @/features/onboarding)
export const MAX_THRESHOLDS = 12;
export function createThresholdSchema(tv: Translator) { /* zod-схема з обох файлів */ }
export function createSettingsSchema(tv: Translator) { /* schema + superRefine */ }
export function createContractSchema(tv: Translator) { /* contract schema */ }
export function appendNextThreshold(current: ThresholdRow[], append: AppendFn) { /* addThreshold без копій */ }
```

### 2) Прибрати `as any` з резолверів
`#PR:` fix(client): type useForm with input/output generics instead of `as any`
`#CODE:`
```ts
// features/entry-form/ui/EntryForm.tsx:71 (та ще 5 місць)
const form = useForm<FormInput, unknown, FormOutput>({
  resolver: zodResolver(schema), // без as any
});
// handleSubmit тепер віддає FormOutput — каст raw as unknown as FormOutput теж зникає
```

### 3) Схеми — у model/, поза тілом компонента
`#PR:` refactor(auth-login): move login/register schemas to model/schema.ts
`#CODE:`
```ts
// features/auth-login/model/schema.ts
export function createLoginSchema(tv: Translator) { ... }
export function createRegisterSchema(tv: Translator) { ... }
// у компоненті: const schema = useMemo(() => createLoginSchema(tv), [tv]);
```

### 4) useAuthGuard
`#PR:` refactor(auth-login): extract useAuthGuard from 4 duplicated page effects
`#CODE:`
```ts
// features/auth-login/model/useAuthGuard.ts
export function useAuthGuard(requirement: 'guest' | 'onboarding' | 'onboarded') {
  // один useEffect з useMeQuery + router.replace; повертає { user, isReady }
}
```

### 5–7) Константи замість магії
`#PR:` refactor(client): name magic values (MAX_THRESHOLDS, entries key prefix, currency)
`#CODE:`
```ts
// entities/entry/api/useMonthQuery.ts
export const entriesQueryKeyPrefix = ['entries'] as const;
export function entriesQueryKey(month: string) {
  return [...entriesQueryKeyPrefix, month] as const;
}
// shared/lib/format.ts — formatCurrency(value: number, currency = 'PLN')
```

### 9) CustomBonuses через RHF+zod
`#PR:` refactor(profile-form): validate custom bonus form with zod resolver

### 10–11, 13) Сервер
`#PR:` refactor(server): type calc settings mappers, name payroll constants
`#CODE:`
```ts
// calculation/calculation.constants.ts
export const NIGHT_BONUS_SHARE_OF_MINIMUM_WAGE = 0.2;
export const OVERTIME_DAY_MULTIPLIER = 1.5;
export const OVERTIME_NIGHT_MULTIPLIER = 2.0;
// entries.service.ts: toCalcSettings(s: UserSettings), monthDateRange(month) helper
```

### 12) Розірвати cross-entity імпорт
`#PR:` refactor(entities): move ThresholdDef/PaymentType to shared type source
`#CODE:` найпростіше — продублювати вузькі типи в `entities/entry/model/types.ts` (типи даних API, не логіка) або винести спільні доменні типи у `shared/types` — рішення за тобою.

### 15) Викинути reindex-хак
`#PR:` refactor(client): drop dead level reindexing in threshold field arrays
`#CODE:` видалити `setTimeout`-блоки; `level` у схемі зробити опційним або прибрати з форми взагалі (сабміт уже пише `level: i + 1`).

### 19) Мемоізувати chartConfig
`#CODE:`
```ts
const chartConfig = useMemo<ChartConfig>(() => ({ ... }), [t]);
```

### 20) Додати ESLint
`#PR:` chore: add eslint config (next/core-web-vitals + typescript) to client and server

## Checklist

| Requirement | Before | After |
|---|---|---|
| FSD shape | 1 cross-entity імпорт, схеми в UI | чисті шари, схеми в model/ |
| DRY | ~350 рядків дубляжу onboarding/profile, guard ×4 | спільна модель + useAuthGuard |
| Dead code | level-reindex хак ×4 | видалено |
| No hard-coded | 12 ×6, PLN ×6, 0.2/1.5/2.0, ['entries'] | іменовані константи |
| State | схеми перестворюються щорендеру | useMemo / model-фабрики |
| TypeScript strict | `as any` ×6 клієнт, `any` ×5 сервер | 0 `any` |
