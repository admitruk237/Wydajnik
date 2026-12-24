# Code Review — Wydajnik

> Real stack: Next.js 16.5 (App Router), React 19, TypeScript 5, TanStack Query 5, react-hook-form 7 + zod 4, next-intl 4, Tailwind 4, Radix/shadcn, recharts 2, Vitest (client); NestJS 11, TypeORM 0.3, PostgreSQL, Jest (server).

## Summary

Рев'ю охоплює клієнт і сервер, усі знайдені проблеми коду виправлені в робочому дереві. Клієнт розкладено за FSD з окремим шаром `views`, межі шарів перевіряє ESLint. Сервер розділено на вузькі сервіси, репозиторії та типізовані DTO. Вразливості в залежностях (#11, #12) закрито оновленням версій.

## Rules compliance

| Rule file | Applies to | Verdict | Notes |
|---|---|---|---|
| `.claude/rules/app.md` | client/app/** | ✅ PASS | Сторінки лише рендерять один view |
| `.claude/rules/views.md` | client/views/** | ✅ PASS | Новий файл правил |
| `.claude/rules/widgets.md` | client/widgets/** | ✅ PASS | — |
| `.claude/rules/features.md` | client/features/** | ✅ PASS | — |
| `.claude/rules/entities.md` | client/entities/** | ✅ PASS | Спільні типи винесено в `shared/types` |
| `.claude/rules/shared.md` | client/shared/** | ✅ PASS | — |
| `.claude/rules/components.md` | client/**/*.tsx | ✅ PASS | `EarningsChart.tsx` 122 рядки при орієнтирі ~120: декларативна розмітка графіка |
| `.claude/rules/api.md` | client/**/api/** | ✅ PASS | — |
| `.claude/rules/naming.md` | client + server | ✅ PASS | — |
| `.claude/rules/code-quality.md` | client + server | ✅ PASS | Без `any`, `!important`, inline-стилів і коментарів |
| `.claude/rules/pitfalls.md` | client/** | ✅ PASS | Застарілі розділи про Zustand прибрано |
| `.claude/rules/nest-module.md` | server/src/** | ✅ PASS | — |
| `.claude/rules/nest-common.md` | server/src/common/** | ✅ PASS | — |
| `.claude/rules/testing.md` | tests | ✅ PASS | Клієнт 252 тести, сервер 161 |
| `.claude/rules/git.md` | ** | ✅ PASS | Зміни не закомічені, чекають на підтвердження |

## Issues

1. **Architecture**: `client/widgets/{dashboard,landing,onboarding,profile,...}` — цілі сторінки лежали у шарі віджетів і імпортували інші віджети. ✅ Виправлено.
2. **DRY**: `features/onboarding` і `features/profile-form` — дубльовані схеми, пороги та поля форм. ✅ Виправлено.
3. **DRY**: `features/auth-login`, `contact-form`, `entry-form`, `summary-entry` — повторювана розмітка полів. ✅ Виправлено.
4. **State**: `useScheduleEditor`, `useLeaveDays`, `useDashboard` — один хук тримав діалоги, чернетку, запити та збереження. ✅ Виправлено.
5. **TypeScript**: близько 90 `as any` у клієнтських тестах. ✅ Виправлено.
6. **CSS quality**: `client/app/globals.css` — `!important` і невживані токени. ✅ Виправлено.
7. **Dead code**: невживані експорти, ключі перекладів, залежності `zustand` і `@radix-ui/react-checkbox`. ✅ Виправлено.
8. **Security**: `features/auth-login/model/authRequestError.ts` — сирий текст помилки сервера показувався користувачу в toast. ✅ Виправлено.
9. **Architecture (server)**: `entries` і `calculation` — великі сервіси змішували запити, розрахунки та формування відповіді. ✅ Виправлено.
10. **Validation (server)**: некоректний `month` давав 500 замість 400; id не перевірялись на UUID. ✅ Виправлено.
11. **Security (client)**: `client/package.json` — `next` 16.4.3 та `axios` мали помірні вразливості за `npm audit`. ✅ Виправлено: `npm audit` показує 0.
12. **Security (server)**: `server/package.json` — транзитивні `glob` і `minimatch` мали високі вразливості, `semver` помірну. ✅ Виправлено: `npm audit` показує 0.

## Recommendations

### 1) Окремий шар сторінок
`#PR:` refactor(client): move pages to the views layer
`#CODE:`
```tsx
export default async function PrivacyPage({ params }: LocaleParams) {
  await activateLocale(params);

  return <PrivacyPolicy />;
}
```

### 2) Спільні налаштування оплати
`#PR:` refactor(client): extract pay-settings feature
`#CODE:`
```ts
import { ThresholdsField, useSettingsForm } from '@/features/pay-settings';
```

### 3) Спільні поля форм
`#PR:` refactor(client): share typed form fields
`#CODE:`
```tsx
<TextField control={form.control} name="email" label={t('email')} />
```

### 4) Вузькі хуки
`#PR:` refactor(client): split schedule, leave and dashboard hooks
`#CODE:`
```ts
const shifts = useShiftStamps(knownDays, isShiftTimeRequired);
const painting = useDraftPainting({ month, initialDraft, brush: shifts.brush });
```

### 5) Типізовані моки
`#PR:` test(client): replace any casts with typed mocks
`#CODE:`
```ts
vi.mocked(useRouter).mockReturnValue(mockOf({ replace }));
```

### 6) Стилі без `!important`
`#PR:` style(client): drop important overrides
`#CODE:`
```css
html:has(body[data-scroll-locked]) {
  scrollbar-gutter: auto;
}
```

### 7) Мертвий код
`#PR:` chore(client): remove unused exports, messages and dependencies
`#CODE:`
```ts
type LeaveMode = 'days' | 'hours';
```

### 8) Помилки авторизації
`#PR:` fix(auth-login): stop showing raw server errors
`#CODE:`
```ts
toast.error(t(isNetworkError(error) ? 'networkError' : errorKey));
```

### 9) Поділ сервісів
`#PR:` refactor(server): split entries and calculation services
`#CODE:`
```
entries/services/{entries,month-summary,leave-summary,day-off-work,derived-entries}.service.ts
```

### 10) Валідація параметрів
`#PR:` fix(server): validate month and uuid params
`#CODE:`
```
common/dto/request/{param/uuid-id.param,query/month.query}.ts
```

### 11) Оновити клієнтські залежності
`#PR:` chore(client): upgrade next and axios
`#CODE:`
```bash
npm audit --omit=dev
```

### 12) Оновити серверні залежності
`#PR:` chore(server): upgrade vulnerable transitive packages
`#CODE:`
```bash
npm audit --omit=dev
```

## Checklist

| Requirement | Before | After |
|---|---|---|
| FSD shape | Сторінки у `widgets`, межі не перевірялись | Шар `views`, `eslint-plugin-boundaries` |
| DRY | Дублі форм, порогів і полів | `pay-settings` і спільні поля у `shared/ui` |
| Dead code | Зайві експорти, ключі, залежності | Прибрано |
| No hard-coded | Магічні числа, назва й кольори в кількох місцях | `shared/config`, `model/constants.ts` |
| State | Великі хуки з кількома обов'язками | Вузькі хуки, стан сервера в TanStack Query |
| TypeScript strict | ~90 `as any` у тестах | 0, `no-explicit-any` як помилка |
