# Специфікація: час зміни замість годин + житловий бонус на рівні акаунту

**Дата:** 2026-07-12
**Статус:** Затверджено до планування

## 1. Огляд

Сьогодні щоденний запис (`DailyEntry`) вимагає вручну вводити `hoursWorked`
(відпрацьовані години) і `nightHours` (нічні години) окремими числовими
полями, а житловий бонус вмикається чекбоксом на кожен день (`housingApplies`).

Змінюємо на:
1. Користувач вводить **час початку та кінця зміни** (`startTime`, `endTime`);
   сервер сам рахує тривалість зміни та скільки з неї припадає на нічне вікно
   22:00–06:00.
2. Житловий бонус стає **виключно налаштуванням акаунту**
   (`UserSettings.housingBonusEnabled`, вже існує) — без денного перемикача.
   Коли увімкнено, бонус нараховується за кожен день, за який є запис зміни.

## 2. Зачеплені компоненти

- `server/src/entries/daily-entry.entity.ts`
- `server/src/entries/dto/upsert-entry.dto.ts`
- `server/src/entries/entries.service.ts`
- `server/src/calculation/calculation.service.ts`
- `server/src/calculation/calculation.types.ts`
- `client/components/entry-form.tsx`
- `client/lib/types.ts`
- `client/messages/{uk,en,pl,ro}.json`

Не зачіпає: `UserSettings` (уже має `housingBonusEnabled`/`housingBonusAmount`
на рівні акаунту — інфраструктура готова), онбординг, дашборд (колонка
"Нічні год." лишається — і далі показує обчислене значення з `nightHours`).

## 3. Модель даних

`daily_entries` (dev, `synchronize: true`, старі дані не важливі — TypeORM сам
перебудує таблицю):

Прибрати:
- `housingApplies: boolean`

Додати:
- `startTime: string` — `@Column({ type: 'time' })`, формат `HH:mm`
- `endTime: string` — `@Column({ type: 'time' })`, формат `HH:mm`

Лишити як обчислені сервером колонки (не вводяться користувачем напряму):
- `hoursWorked: number` — тривалість зміни в годинах
- `nightHours: number` — частина зміни, що припадає на 22:00–06:00

Запис належить дню, в який зміна **почалась** (`date` — без змін), навіть
якщо зміна закінчується наступного календарного дня.

## 4. Розрахунок тривалості й нічних годин (бекенд)

Рахується один раз при збереженні запису, у `EntriesService.upsert()`
(новий приватний метод, наприклад `computeShift(startTime, endTime)`), і
результат (`hoursWorked`, `nightHours`) записується в сутність разом із
сирими `startTime`/`endTime`. `CalculationService` не змінюється — він і
далі отримує вже готові `hoursWorked`/`nightHours` через `DailyInput`.

Алгоритм (усе в хвилинах від півночі дня зміни):

```
startMin = start.hours * 60 + start.minutes
endMin   = end.hours * 60 + end.minutes

durationMin = endMin > startMin
  ? endMin - startMin
  : endMin - startMin + 24 * 60      // перехід через північ

shiftEndMin = startMin + durationMin

// нічне вікно 22:00 → 06:00 наступного дня — один безперервний проміжок
// на цій же числовій осі: [1320, 1800)
nightStart = 22 * 60   // 1320
nightEnd   = 30 * 60   // 1800 (= 06:00 наступного дня)

overlapStart = max(startMin, nightStart)
overlapEnd   = min(shiftEndMin, nightEnd)
nightMin     = max(0, overlapEnd - overlapStart)

hoursWorked = durationMin / 60
nightHours  = nightMin / 60
```

**Перевірка на прикладі з ТЗ:** старт 16:00 (960 хв), кінець 03:00 (180 хв).
`durationMin = 180 - 960 + 1440 = 660` → 11 год. `shiftEndMin = 1620`.
`overlap = [max(960,1320), min(1620,1800)) = [1320,1620)` → 300 хв = **5 год**
нічних. Збігається з очікуванням.

**Валідація:** якщо `startTime === endTime` (`durationMin === 0`) —
помилка валідації (аналог теперішньої вимоги `hoursWorked > 0`), повідомлення
через існуючий ключ `validation.positive`.

## 5. Житловий бонус

`CalculationService.calculateDaily` і `calculateMonthly`: прибрати умову
`&& housingApplies` / `.filter(e => e.housingApplies)`. Бонус залежить
лише від `settings.housingBonusEnabled`:

- `calculateDaily`: `housingBonus = settings.housingBonusEnabled ? settings.housingBonusAmount : 0`
- `calculateMonthly`: `housingBonus = settings.housingBonusEnabled ? entries.length * settings.housingBonusAmount : 0`

`DailyInput` (у `calculation.types.ts`) втрачає поле `housingApplies`.

## 6. API-контракт

`UpsertEntryDto`:
- прибрати `hoursWorked`, `nightHours`, `housingApplies`
- додати `startTime: string` (`@Matches(/^([01]\d|2[0-3]):[0-5]\d$/)`),
  `endTime: string` (та сама валідація)

Відповідь API (`GET /entries/month`) як і раніше повертає обчислені
`hoursWorked`/`nightHours` на кожен день — плюс тепер `startTime`/`endTime` —
для відображення в таблиці дашборду й переднього заповнення форми при
редагуванні.

## 7. Клієнт

`client/components/entry-form.tsx`:
- прибрати числові поля `hoursWorked`, `nightHours` і чекбокс `housingApplies`
- додати два `<Input type="time">` — `startTime`, `endTime`
- zod-схема: `startTime`/`endTime` — обов'язкові рядки формату `HH:mm`,
  `.refine` що вони не рівні (дублює серверну валідацію на клієнті для
  миттєвого фідбеку)
- форма не показує обчислені `nightHours` одразу після вводу (без дублювання
  логіки нічного вікна на клієнті) — користувач бачить їх у таблиці
  дашборду після збереження

`client/lib/types.ts`: `DailyEntryRow` і `UpsertEntryDto` — прибрати
`housingApplies`, додати `startTime`/`endTime` (лишити `hoursWorked`/
`nightHours` як read-only обчислені поля в `DailyEntryRow`, прибрати з
`UpsertEntryDto`).

## 8. i18n (`uk`, `en`, `pl`, `ro`)

У розділі `log`:
- прибрати `hoursWorked`, `nightHours` (лейбли інпутів), `housingApplies`
- додати `startTime`, `endTime`

Ключ `dashboard.tableNightHours` лишається без змін (колонка й далі показує
обчислене значення).

## 9. Поза межами цієї зміни

- Міграція історичних записів (дані не важливі, узгоджено з користувачем).
- Урахування перерв/обіду в тривалості зміни — не запитувалось, не рахуємо.
- Відображення обчислених нічних годин у самій формі логування в реальному
  часі — свідомо не робимо, щоб не дублювати логіку нічного вікна на клієнті.
