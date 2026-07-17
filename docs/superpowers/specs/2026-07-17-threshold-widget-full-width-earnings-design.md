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

### 2.2 Друге виправлення: "бракує" = розрив сьогодні, не прогноз на решту місяця

Після першого перефразування текст усе ще був прив'язаний до
`push.totalPointsNeeded` = `requiredRatePerHour × решта_робочих_годин`
= скільки пунктів треба **зверху** заробити за всі години, що
лишились, аби середня видайність за ввесь місяць дотягнула до порогу
(враховує компаундинг — кожна майбутня година з нижчою видайністю
тягне середнє вниз). Це давало непропорційно велике число (напр.
17453.59) і плутало користувача, який очікував простий поточний
розрив.

За фідбеком — потрібен саме поточний розрив: скільки пунктів бракує,
щоб видайність **на сьогодні** (тобто `totalValue / totalHours` вже
відпрацьованого) дорівнювала мінімуму наступного порогу. Це вже існуюче
поле `widgets.pointsToNext` (те саме число, що й у верхньому короткому
рядку "Пунктів до наступного порогу"). Обидва віджети (`ThresholdWidget`
рядок `pushToNextPointsDetailed`, `BufferWidget` рядок `pushToNextPoints`)
тепер підставляють `widgets.pointsToNext` замість `push.totalPointsNeeded`.
`push.totalPointsNeeded` лишається в `PushToNextProjection` (досі
потрібне для розрахунку `thresholdBonus` при `per_package` і покрите
тестами), просто більше нічого з UI на нього не посилається.

### 2.3 Іконки в `StatItem` — вертикальне центрування

`StatItem` (картки "Ставка", "Запас пунктів" тощо) мав `items-start` +
`mt-0.5` на іконці — іконка "прилипала" до верху картки замість
центру відносно двох рядків (label + value). Змінено на
`items-center` без offset.

## 3. Поза межами цієї зміни

- `MonthTable`/`totals-row` не змінюються.
- `calculateStayOnThreshold` не змінюється.

## 4. Додатково: видалення запису з таблиці

**Проблема:** `entities/entry` вже має готові `deleteEntry` API-виклик і
`useDeleteEntryMutation` (invalidate `['entries']` on success), і `log.json`
вже має ключі `deleteButton`/`deleteConfirm` — усе підготовлено, але ніде
не підключено. Видалити запис із таблиці зараз неможливо.

**Перша ітерація (переглянута):** видалення підключили через `EntryForm`
(діалог "Денний запис") — кнопка видалення під кнопкою "Зберегти", той
самий патерн, що `DeleteAccountDialog` для акаунту. За фідбеком
користувача перенесено — кнопка видалення має бути **в самій таблиці**,
а не в модалці редагування/додавання запису.

**Фінальне рішення:** кнопка-іконка (`Trash2`) в кожному рядку
`MonthTable`, поруч із "Редагувати":

- `widgets/month-table/model/useMonthTable.ts` (новий) — інкапсулює
  стан підтвердження й саму мутацію: `pendingDeleteId` (id запису, що
  чекає підтвердження, або `null`), `handleDeleteRequest(id)` (клік по
  іконці кошика в рядку), `handleDeleteDialogChange(open)` (закриття
  діалогу без підтвердження), `handleDeleteConfirm()` (виклик
  `useDeleteEntryMutation().mutateAsync`, toast `deleteSuccess`/`deleteError`).
- `widgets/month-table/ui/DeleteEntryDialog.tsx` (новий) — керований
  ззовні `Dialog` (без `DialogTrigger` — відкриття керує
  `pendingDeleteId !== null` з хука), той самий текст/кнопки, що й у
  видаленій першій ітерації.
- `MonthTable.tsx`: у комірці з кнопкою "Редагувати" додано другу кнопку
  — icon-only, `variant="ghost"`, `aria-label={tLog('deleteButton')}`
  (а11y-вимога для icon-only кнопок), `onClick={() => handleDeleteRequest(day.id)}`.
  Один спільний `<DeleteEntryDialog>` рендериться раз, під `<Table>`.
- `EntryForm.tsx` повернуто до стану без видалення (прибрано
  `existingEntry`, `useDeleteEntryMutation`, кнопку й вкладений діалог) —
  `features/entry-form/ui/DeleteEntryDialog.tsx` видалено як
  невикористаний.
- i18n-ключі `log.deleteButton`/`deleteConfirm`/`deleteSuccess`/`deleteError`
  лишаються ті самі — використовуються з `MonthTable` замість `EntryForm`.

### 4.1 Виправлення: ICU quoting з'їдав `{value}`

Перше формулювання `pushToNextBonus` містило `'{value}'` (в одинарних
лапках). В ICU MessageFormat (next-intl) одинарна лапка починає
"quoted literal" — текст усередині НЕ інтерпольється, тобто `{value}`
показувалось буквально як текст `{value}` замість підставленого числа.
Виправлено прибиранням одинарних лапок — `Поріг {level} ({value})`
замість `Поріг {level} '{value}'`, в усіх 4 локалях.
