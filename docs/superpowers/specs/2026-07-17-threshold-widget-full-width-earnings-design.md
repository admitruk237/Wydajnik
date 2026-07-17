# Специфікація: розтягнути "Видайність" на всю ширину + показати потенційний заробіток

**Дата:** 2026-07-17
**Статус:** Затверджено до планування (автономна робота за прямим дозволом користувача)

## 1. Проблема

На дашборді `ThresholdWidget` ("ВИДАЙНІСТЬ") рендериться всередині
`grid md:grid-cols-2` разом з `BufferWidget` (`client/app/[locale]/dashboard/page.tsx`).
Коли `BufferWidget` не показується (поза останніми 3 днями місяця),
`ThresholdWidget` лишається єдиною дитиною grid-контейнера й через
`md:grid-cols-2` займає лише одну колонку (половину ширини екрана) —
виглядає "стиснутим", хоча має займати весь рядок.

Блок "Піднажми!" всередині `ThresholdWidget` вже показує потрібну
видайність/год (`pushToNextRateDetailed`) і загальну кількість пунктів
(`pushToNextPointsDetailed`), але **не показує потенційний заробіток**,
хоча ці дані вже обчислюються (`push.potentialMonthlyEarnings` з
`calculatePushToNext`) і вже виводяться в сусідньому `BufferWidget`
через ключ `pushToNextEarnings` (наявний у всіх 4 локалях).

## 2. Рішення

1. **Layout (`client/app/[locale]/dashboard/page.tsx`):** замінити
   `grid gap-3 sm:gap-4 md:grid-cols-2` на `flex flex-col gap-3 sm:gap-4`
   для контейнера `ThresholdWidget`/`BufferWidget` (і відповідний
   skeleton-блок). Обидва віджети завжди на всю ширину, один під одним —
   узгоджено з рештою сторінки (`MonthTable`, `EarningsChart` — теж
   full-width картки).
2. **`ThresholdWidget.tsx`:** у блоці "Піднажми!" додати третій рядок
   із доплатою за поріг (не всією проєктованою зарплатою — див. п. 2.1).

### 2.1 Виправлення семантики: доплата за поріг, а не вся зарплата

Первинна реалізація показувала `push.potentialMonthlyEarnings` — усю
проєктовану базову оплату за місяць за ставкою **наступного** порогу.
За фідбеком користувача це неправильна метрика: людині потрібна лише
**різниця**, яку дає перехід на наступний поріг (доплата), а не вся
зарплата. `BufferWidget` мав той самий недолік (та сама формула, той
самий i18n-ключ) — виправлено в обох.

- `calculatePushToNext` (`entities/entry/model/projection.ts`):
  `PushToNextInput` отримує новий обов'язковий параметр `currentThreshold:
  ThresholdSummary | null`. Замість `potentialMonthlyEarnings` повертає
  `thresholdBonus: number | null` = (проєктована оплата за ставкою
  наступного порогу) − (та сама проєкція, але за ставкою **поточного**
  порогу, для тих самих прогнозованих totals). `null`, коли
  `currentThreshold` відсутній.
- Обидва віджети передають `currentThreshold: widgets.currentThreshold`
  і виводять `push.thresholdBonus` замість `push.potentialMonthlyEarnings`.
- i18n-ключ перейменовано `pushToNextEarnings` → `pushToNextBonus`,
  текст змінено з "Заробиш за місяць: {amount}" на "Доплата за поріг:
  {amount}" (і відповідники en/pl/ro) — щоб назва ключа й текст не вводили
  в оману щодо значення.
- `pushToNextPointsDetailed` теж переформульовано за фідбеком: замість
  "Загалом має бути {points} пунктів" (звучить як загальний підсумок) —
  "Тобі бракує {points} пунктів до наступного порогу" (дефіцит/nехватка).
  Сама формула (`totalPointsNeeded = requiredRatePerHour × решта_робочих_годин`)
  не змінюється — вона й так рахує пункти, яких бракує на решту місяця,
  просто стара фраза описувала це неточно.

## 3. Поза межами цієї зміни

- `MonthTable`/`totals-row` не змінюються.
- `calculateStayOnThreshold` не змінюється.

## 4. Додатково: видалення запису з таблиці

**Проблема:** `entities/entry` вже має готові `deleteEntry` API-виклик і
`useDeleteEntryMutation` (invalidate `['entries']` on success), і `log.json`
вже має ключі `deleteButton`/`deleteConfirm` — усе підготовлено, але ніде
не підключено. Видалити запис із таблиці зараз неможливо.

**Рішення:** підключити видалення через вже наявний `EntryForm` (діалог
"Денний запис", що відкривається кнопкою "Редагувати" в `MonthTable`) —
той самий патерн, що `features/delete-account/ui/DeleteAccountDialog.tsx`
використовує для акаунту: вкладений `Dialog` з підтвердженням.

- `EntryForm.tsx`: додати `const existingEntry = monthQuery.data?.days.find((d) => d.date === date) ?? null` —
  похідне значення в рендер-фазі (без нового `useEffect`/стану), що дає
  `existingEntry.id` для видалення.
- Коли `existingEntry` існує (редагування, не створення нового запису) —
  під кнопкою "Зберегти" рендериться кнопка `variant="destructive"`
  (`t('deleteButton')`), що відкриває вкладений `Dialog` із
  `DialogTitle=t('deleteButton')`, `DialogDescription=t('deleteConfirm')`,
  і футером "Скасувати" (`common.cancel`) / "Видалити" (`common.delete`).
- Підтвердження викликає `useDeleteEntryMutation().mutateAsync(existingEntry.id)`,
  на успіх — toast (`t('deleteSuccess')`, новий ключ) і `onSaved()` (закриває
  зовнішній діалог редагування, той самий callback, що й після збереження);
  на помилку — toast (`t('deleteError')`, новий ключ).
- Нові i18n-ключі `log.deleteSuccess`/`log.deleteError` додаються в
  uk/en/pl/ro поряд із наявними `saveSuccess`/`saveError`.
- `MonthTable.tsx` не змінюється — видалення йде через уже наявний потік
  "Редагувати" → `EntryForm`, а не через окрему кнопку в рядку таблиці,
  щоб не дублювати підтвердження (`Dialog` у `Dialog`) і перевикористати
  вже підготовлені `log.deleteButton`/`deleteConfirm`.
