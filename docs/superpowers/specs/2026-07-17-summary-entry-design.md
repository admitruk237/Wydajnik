# Підсумковий (catch-up) запис — дизайн

## Проблема

Коли людина вперше реєструється в додатку в середині місяця, вона вже могла відпрацювати
частину періоду до реєстрації. Якщо продуктивність вимірюється "лічильником" (`productivityMeasure: 'points'`,
scanner-лічильник), перший реальний запис юзає `computeCounterDiff` проти `sumPriorDaysTotal`
(`client/features/entry-form/model/counterDiff.ts`) — а оскільки "попередніх днів" у системі
ще нема, вся накопичена лічильником сума приписується годинам ОДНІЄЇ зміни. Це дає
аномально високу видайність (`totalValue / hoursWorked`) для першого запису.

Людина не хоче вручну заводити кожен пропущений день окремо — потрібен спосіб один раз
вказати "скільки годин і нічних годин я вже відпрацював(-ла) і скільки пунктів набрав(-ла)
до того, як почав(-ла) користуватись додатком", і щоб це коректно увійшло і в місячні суми,
і в базу для наступного розрахунку різниці лічильника.

## Що НЕ вирішуємо

- Розбивку підсумкового періоду на окремі дні (свідомо один агрегований рядок).
- Overtime-години для підсумкового запису (`umowa_o_prace`) — завжди `0`, не поле форми.
- Вибір дати користувачем — дата обчислюється сервером автоматично.

## Модель даних

`DailyEntry` (`server/src/entries/entities/daily-entry.entity.ts`): `startTime`/`endTime`
стають `nullable` (нова TypeORM-міграція). Коли обидва `null` — рядок є підсумковим:
`hoursWorked`/`nightHours` введені напряму користувачем, а не обчислені через `computeShift`.
`overtimeDayHours`/`overtimeNightHours` завжди `0`. Унікальність `(user, date)` лишається без змін.

Жодних змін у `CalculationService` не потрібно — він і так оперує узагальненим `DailyInput`
(`totalValue`, `hoursWorked`, `nightHours`), байдужим до походження цих чисел.

## Серверне API

Новий DTO `CreateSummaryEntryDto`:
```ts
totalValue: number;   // @Min(0)
hoursWorked: number;  // @Min(0.01)
nightHours: number;   // @Min(0), custom-валідатор: nightHours <= hoursWorked
```

Новий метод `EntriesService.createSummary(userId, dto)`:
1. Визначає дату: `earliest` = мінімальна `date` серед записів користувача в поточному
   календарному місяці; якщо записів немає — `today`. Кандидат = `earliest - 1 день`
   (або `today - 1`, якщо записів немає).
2. Якщо на дату-кандидат уже існує **звичайний** запис — відступає ще на день назад
   (`-2`, `-3`, …), поки не знайде вільну дату або вже існуючий **підсумковий** запис.
3. Якщо знайдено існуючий підсумковий запис — оновлює його (один підсумок на місяць,
   ідемпотентний upsert). Інакше — створює новий рядок із `startTime: null`, `endTime: null`.

Новий ендпоінт: `POST /entries/summary` (у `EntriesController`, константа
`ENTRIES_ROUTES.SUMMARY` в `entries.routes.ts`). Захищений глобальним `JwtAuthGuard` —
жодних додаткових `@UseGuards`.

`EntriesService.getMonth` без змін по суті — підсумковий рядок повертається серед `days`
як звичайний; клієнт відрізняє його за `startTime === null`.

## Клієнтська частина

**`entities/entry/api/useCreateSummaryEntryMutation.ts`** — `POST /entries/summary`,
за зразком `useUpsertEntryMutation`; інвалідовує `monthQueryKey` при успіху.

**Нова фіча `features/summary-entry/`:**
- `model/schema.ts` — zod: `totalValue` (≥0), `hoursWorked` (≥0.01), `nightHours`
  (≥0, ≤ `hoursWorked`).
- `ui/SummaryEntryForm.tsx` — 3 інпути (без дати, без start/end time), власна кнопка
  сабміту, виклик мутації, потім `onSaved()`. Самодостатній — переюзається і в onboarding,
  і на dashboard без додаткової обв'язки.
- `index.ts` — публічний експорт `SummaryEntryForm`.

**Dashboard (`app/[locale]/dashboard/page.tsx`):** друга кнопка в шапці поруч з "Додати
запис" (`variant="outline"`) відкриває другий `Dialog` із `SummaryEntryForm` — той самий
патерн, що вже є для `EntryForm`.

**Редагування підсумкового рядка:** підсумковий запис — звичайний рядок `MonthTable`, нових
колонок не треба (`startTime`/`endTime` там і зараз не показуються). Дата отримує
візуальну позначку (напр. підпис "Підсумок"). Клік "Редагувати" на цьому рядку відкриває
`SummaryEntryForm`, а не `EntryForm` — `DashboardPage` перевіряє
`data.days.find(d => d.date === date)?.startTime === null` і показує потрібну форму.

**Onboarding (`OnboardingWizard.tsx`):** один додатковий крок наприкінці обох гілок
(zlecenie/umowa_o_prace) — перемикач "Так/Ні" ("Ви вже працювали в цьому місяці до
реєстрації?"), за патерном існуючого кроку 1. При "Так" — інлайново рендериться той самий
`SummaryEntryForm`; при "Ні" — звичайна кнопка "Далі". Мінімізує новий код у й так
великому файлі (801 рядок) — логіка живе в `summary-entry`, а не дублюється.

## Видалення

Підсумковий рядок — звичайний `DailyEntry`, тож наявний `DeleteEntryDialog`/
`DELETE /entries/:id` працює без змін.

## i18n

Новий неймспейс `summaryEntry` у `client/messages/{pl,en,uk,ro}.json`: заголовок форми,
лейбли `hoursWorked`/`nightHours` (`totalValue`-лейбл переюзає `log.totalValuePoints` /
`log.totalValuePackages`), кнопка на dashboard, текст кроку в onboarding (Так/Ні-питання +
опис), фраза для toast-помилки.

## Тестування

- **Сервер** (`entries.service.spec.ts`): `createSummary` — створення з нуля, upsert
  існуючого підсумку, колізія зі звичайним записом (відступ назад), вибір дати
  (`earliest - 1` vs `today - 1` коли записів немає).
- **Клієнт** (`SummaryEntryForm.test.tsx`): валідація + сабміт, за зразком `EntryForm.test.tsx`.
- **Клієнт** (`counterDiff.test.ts`): підтверджуючий кейс — `sumPriorDaysTotal` враховує
  підсумковий рядок як звичайний день.
- Ручна перевірка повного флоу (`/verify`) після імплементації: dashboard-кнопка,
  onboarding-крок, редагування, видалення.
