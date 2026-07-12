# Специфікація: розширені віджети порогу видайності + прогноз до кінця місяця

**Дата:** 2026-07-12
**Статус:** Затверджено до планування

## 1. Огляд

Дашборд зараз показує два віджети: "Поточний поріг" (рівень + середні години на
день, завжди видно) і "Запас" (пункти запасу, запас/год, пунктів до наступного
порогу, "орієнтовно одиниць до наступного" — видно лише в останні 7 днів місяця).

Замінюємо на:
1. **"Поточний поріг"** (завжди видимий) — додатково показує ставку порогу
   (PLN/год), точну видайність, і запас у трьох формах: пункти, пункти/год,
   години (у форматі "6 год 54 хв").
2. **Прогноз до кінця місяця** (видимий в останні 3 дні місяця замість 7) —
   скільки робочих днів лишилось (субота завжди вихідна, неділя робоча),
   скільки з них можна не працювати і залишитись на поточному порозі, яка
   мінімальна видайність потрібна на решту робочих годин інакше, і — якщо це
   реалістично (≤300 пунктів/год) — скільки пунктів і яка видайність/год
   потрібні, щоб закрити наступний поріг, а також **скільки PLN базової
   оплати за місяць це дало б** (за ставкою наступного порогу, якщо його
   дійсно закрити).

Поле `estimatedUnitsToNext` (застаріла метрика "пунктів_до_наступного ÷
середньогодин", яку ніде більше не використовують) прибирається — його
замінює прогноз "піднажми".

## 2. Зачеплені компоненти

- `server/src/calculation/calculation.types.ts`
- `server/src/calculation/calculation.service.ts`
- `server/src/calculation/calculation.service.spec.ts`
- `client/lib/types.ts`
- `client/lib/month.ts`
- `client/lib/format.ts`
- `client/lib/projection.ts` (новий)
- `client/components/threshold-widget.tsx`
- `client/components/buffer-widget.tsx`
- `client/app/[locale]/dashboard/page.tsx`
- `client/messages/{uk,en,pl,ro}.json`

## 3. Зафіксовані бізнес-правила

- **Робочий тиждень:** усі дні, крім суботи. Неділя — робочий день. Державні
  свята й додаткові вихідні працівника поки не враховуються (явно поза межами
  цієї зміни).
- **"Запас у годинах"** = скільки годин з нульовою видайністю (0 пунктів)
  можна додати до вже відпрацьованого і залишитись на поточному порозі:
  `запас_годин = запас_пунктів ÷ мінімум_поточного_порогу`.
  (Похідні: якщо додати H годин з нульовим виходом, середня видайність стає
  `totalValue / (totalHours + H)`, і вона `>= minValue` рівно коли
  `H <= (totalValue - minValue*totalHours) / minValue = запас_пунктів / minValue`.)
- **"Скільки днів можна не працювати"** = `запас_годин ÷ середньогодин_на_день`,
  обмежено кількістю робочих днів, що лишились у місяці.
- **Мінімальна видайність на решту робочих годин, щоб зберегти поточний
  поріг** (коли повністю відпочити вже не вистачить запасу):
  `max(0, мінімум_поточного_порогу − запас_пунктів ÷ решта_робочих_годин)`,
  де `решта_робочих_годин = решта_робочих_днів × середньогодин_на_день`.
- **"Піднажми" (наступний поріг):** потрібна видайність на решту робочих
  годин: `видайність_потрібна = мінімум_наступного + пунктів_до_наступного ÷ решта_робочих_годин`.
  Загальна кількість пунктів, яку треба закрити за решту робочих годин:
  `видайність_потрібна × решта_робочих_годин`.
  Показувати цей блок **лише якщо** `видайність_потрібна <= 300` (реалістична
  межа пунктів/год — константа `REALISTIC_MAX_RATE_PER_HOUR`).
- **Потенційний заробіток при досягненні наступного порогу** (лише коли блок
  "піднажми" показується, тобто досяжно): базова оплата за весь місяць за
  ставкою наступного порогу, спроєктована на прогнозовані підсумкові
  пункти/години:
  - `per_hour`: `наступна_ставка × (totalHours + решта_робочих_годин)`
  - `per_package`: `наступна_ставка × (totalValue + загальна_кількість_пунктів_на_піднажми)`
  Це лише базова оплата (без нічного/житлового бонусу) за ставкою нового
  порогу — так само, як існуючий `basePay` у `calculateMonthly`.
- Якщо `avgDailyHours` невідомий (немає записів за місяць) або робочих днів
  не лишилось — прогнозні поля повертають `null` / секція не рендериться.
- Якщо `currentThreshold.minValue <= 0` (найнижчий поріг від нуля) — "запас у
  годинах" не визначений (ділення на нуль) → `null`.

## 4. Модель даних (сервер)

`WidgetData` (`calculation.types.ts`):

```ts
export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  nextThreshold: ThresholdDef | null;   // НОВЕ — потрібне на клієнті для рівня/ставки/мінімуму наступного порогу
  productivity: number | null;           // НОВЕ — точна видайність (totalValue / totalHours)
  paymentType: PaymentType;              // НОВЕ — потрібне клієнту для проєкції потенційного заробітку
  avgDailyHours: number | null;
  pointsBuffer: number | null;
  pointsBufferPerHour: number | null;
  pointsToNext: number | null;
  // estimatedUnitsToNext — ВИДАЛЕНО
}
```

`CalculationService.calculateWidgets`: додати `productivity`, `nextThreshold`
й `settings.paymentType` в обидва `return` (ранній вихід при `totalHours <= 0`
і звичайний), прибрати обчислення `estimatedUnitsToNext`. Решта методу (пошук
`current`/`next`, `pointsBuffer`, `pointsBufferPerHour`, `pointsToNext`) —
без змін. `totalHours`/`totalValue` клієнту брати не звідси, а з уже наявного
`MonthResponse.monthly` (`totalHours`, `totalValue`) — нове поле для них у
`WidgetData` не потрібне.

## 5. Клієнтські утиліти

`client/lib/month.ts` — додати:
- `remainingWorkingDays(date: string): number` — кількість днів від `date`
  (включно) до кінця місяця, за винятком субот.
- `isInLastThreeDaysOfMonth(date: string): boolean` — аналог існуючого
  `isInLastSevenDaysOfMonth`, але з вікном 3 дні. Обидві функції рефакторяться
  на спільний приватний helper `isWithinLastDaysOfMonth(date, n)`, щоб не
  дублювати математику дня місяця.

`client/lib/format.ts` — додати:
- `splitHoursMinutes(hours: number): { hours: number; minutes: number }` —
  розкладає дробові години на цілі години й хвилини (округлення до 60 хв
  переносить у +1 годину). **Не** повертає готовий рядок і не містить
  локалізованого тексту — `lib/format.ts` не має доступу до `next-intl`, а
  застосунок має 4 локалі (uk/en/pl/ro). Компонент сам збирає рядок через
  `t('common.hours')`/`t('common.minutes')`, напр.
  `` `${parts.hours} ${tCommon('hours')} ${parts.minutes} ${tCommon('minutes')}` ``
  → "6 год 54 хв" в uk, "6 h 54 min" в en тощо.

`client/lib/projection.ts` (новий файл) — чисті функції без побічних ефектів,
що інкапсулюють формули з розділу 3:

```ts
export const REALISTIC_MAX_RATE_PER_HOUR = 300;

export interface ThresholdSummary {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

export interface StayOnThresholdProjection {
  restableHours: number | null;
  restableDays: number | null;
  /** true when restableHours alone covers all remaining working hours
   *  (buffer is enough to coast to month end) — computed from the
   *  unrounded comparison, not by comparing rounded restableDays to
   *  remainingWorkingDays (avoids float-rounding edge cases). */
  fullyCovered: boolean;
  minSustainableRate: number | null;
}

export function calculateStayOnThreshold(
  currentThreshold: ThresholdSummary | null,
  pointsBuffer: number | null,
  avgDailyHours: number | null,
  remainingWorkingDays: number,
): StayOnThresholdProjection;

export interface PushToNextInput {
  nextThreshold: ThresholdSummary | null;
  pointsToNext: number | null;
  avgDailyHours: number | null;
  remainingWorkingDays: number;
  paymentType: 'per_hour' | 'per_package';
  totalHours: number;   // from MonthResponse.monthly.totalHours
  totalValue: number;   // from MonthResponse.monthly.totalValue
}

export interface PushToNextProjection {
  achievable: boolean;
  totalPointsNeeded: number | null;
  requiredRatePerHour: number | null;
  /** PLN base pay projected for the whole month at the next threshold's
   *  rate, assuming the required pace is hit — null when not achievable. */
  potentialMonthlyEarnings: number | null;
}

export function calculatePushToNext(
  input: PushToNextInput,
): PushToNextProjection;
```

Parameters are bundled into one input object (rather than positional args)
because this function now takes 7 values — positional args at that count
are error-prone to call correctly.

## 6. Клієнтський UI

`client/components/threshold-widget.tsx` — додати під існуючий рядок рівня:
- ставка поточного порогу (`currentThreshold.rate`) з підписом
- точна видайність (`widgets.productivity`, `formatNumber`)
- запас: пункти (`pointsBuffer`), пункти/год (`pointsBufferPerHour`), години
  (`calculateStayOnThreshold(...).restableHours` розкладені через
  `splitHoursMinutes` і зібрані в рядок з `tCommon('hours')`/`tCommon('minutes')`)

`client/components/buffer-widget.tsx` — переробити вміст (назва файлу й
експортована назва компонента лишаються, щоб не чіпати імпорт у
`dashboard/page.tsx` без потреби):
- "Робочих днів лишилось: N"
- Якщо `fullyCovered === true` (запасу вистачає на весь залишок місяця) —
  повідомлення "можна відпочивати" без цифри мінімальної видайності. Інакше —
  "можна не працювати {restableDays} дн." + "мінімальна видайність на решту:
  {minSustainableRate}".
- Якщо `pushToNext.achievable` — блок "Піднажми!" з
  `totalPointsNeeded`/`requiredRatePerHour`/`potentialMonthlyEarnings`
  (форматується через `formatCurrency`). Інакше блок не рендериться (немає
  `next` порогу або нереалістично).

`client/app/[locale]/dashboard/page.tsx`:
- `showBufferWidgets` тепер на `isInLastThreeDaysOfMonth` замість
  `isInLastSevenDaysOfMonth`.
- `EMPTY_WIDGETS` — додати `nextThreshold: null, productivity: null,
  paymentType: 'per_hour'` (значення не використовується, доки є записи;
  плейсхолдер лише для типу до першого реального завантаження), прибрати
  `estimatedUnitsToNext`.

## 7. i18n (`uk`, `en`, `pl`, `ro`)

У розділі `dashboard` додати ключі (значення нижче — українські, інші локалі
дзеркалять переклад): `currentRate` ("Ставка"), `exactProductivity`
("Видайність"), `pointsBufferHours` ("Запас у годинах"),
`remainingWorkingDays` ("Робочих днів лишилось"), `canRestFully` ("Можеш
відпочивати до кінця місяця"), `canRestDays` ("Можна не працювати:
{days} дн."), `minSustainableRate` ("Мінімальна видайність на решту:
{value}"), `pushToNextTitle` ("Піднажми!"), `pushToNextPoints` ("Треба
закрити: {points} пунктів"), `pushToNextRate` ("{rate} пунктів/год"),
`pushToNextEarnings` ("Заробиш за місяць: {amount}"). Прибрати
`estimatedUnitsToNext`. У `common` додати `minutes` ("хв") поряд з існуючим
`hours` ("год") для `formatHoursMinutes`.

## 8. Поза межами цієї зміни

- Державні свята й персональні вихідні працівника (явно відкладено).
- Потенційний заробіток рахується лише як базова оплата за ставкою (без
  проєкції нічного/житлового бонусу на решту місяця) — узгоджується з тим, що
  й "пункти"/"видайність" по всьому цьому фічесеті не враховують бонуси.
- Історичні (застарілі) записи в БД не мігруються — це суто нові поля
  відповіді API, зворотної несумісності немає (клієнт і сервер деплояться
  разом).
