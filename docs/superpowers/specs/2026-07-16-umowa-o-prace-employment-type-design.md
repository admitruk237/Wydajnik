# Специфікація: тип працевлаштування "umowa o pracę" (третій тип працівників)

**Дата:** 2026-07-16
**Статус:** Затверджено до планування (користувач надав картбланш, автономне виконання)

## 1. Огляд

Сьогодні система рахує оплату лише за однією моделлю ("zlecenie" — оплата за
годину чи за одиницю виробленого, з бонусом за поріг продуктивності). Додаємо
другий тип працевлаштування — **umowa o pracę** (штатні працівники,
"pracownicy etatowi") — з іншою моделлю оплати:

- фіксована **ставка брутто за годину**;
- доплата за **нічні години**;
- доплата за **надгодини** (окрема ставка для денних і нічних надгодин);
- **премія акордова** — та сама механіка порогів продуктивності
  (`видайність = totalValue / hoursWorked`), але замість "ставка × години"
  рахується "ставка × кількість зроблених пунктів" (формула, ідентична
  існуючому `paymentType: 'per_package'`);
- довільні **додаткові премії** — іменовані суми, які користувач додає й
  прибирає коли завгодно; діють щомісяця (не одноразово), поки їх не видалили.

Тип працевлаштування обирається при онбордингу, і його **можна змінити пізніше**
в профілі (це перемикач у налаштуваннях, не незмінний вибір при реєстрації).

Надгодини = усе, що понад 8 год за зміну (`hoursWorked > 8`).

## 2. Підхід

Обрано **підхід B**: `UserSettings` лишається як є (для zlecenie), додається
лише поле-перемикач `employmentType`. Нова, повністю окрема сутність
`ContractSettings` (1:1 з User) тримає все специфічне для umowa o pracę.
`DailyEntry` перевикористовується для обох типів, з двома новими
обчислюваними колонками для надгодин. `CalculationService` отримує другий,
паралельний набір методів для контрактного розрахунку, що перевикористовує
вже існуючий `findThreshold` і формулу `rate * totalValue`.

## 3. Зачеплені компоненти

**Сервер:**
- `server/src/settings/entities/user-settings.entity.ts` — нове поле `employmentType`
- `server/src/users/users.service.ts` — `createWithDefaults` створює також `ContractSettings`
- Новий модуль `server/src/contract-settings/` (dto/entities/constants/service/controller/module)
- `server/src/entries/entities/daily-entry.entity.ts` — нові колонки `overtimeDayHours`/`overtimeNightHours`
- `server/src/entries/shift-time.util.ts` — розширення `computeShift`
- `server/src/entries/entries.service.ts` — розгалуження за `employmentType`
- `server/src/calculation/calculation.types.ts`, `calculation.service.ts` — нові типи й методи
- Нова міграція (`npm run migration:generate`)

**Клієнт:**
- `client/entities/settings/model/types.ts` — `EmploymentType`, поле в `UserSettings`
- Новий entity-слайс `client/entities/contract-settings/` (model/api/index.ts)
- `client/entities/entry/model/types.ts` — нові поля в `DailyEntryRow`
- `client/features/onboarding/` — крок 0 (вибір типу) + розгалуження кроків, спільні під-компоненти для порогової таблиці
- `client/features/profile-form/` — розгалуження секцій за типом + блок кастомних премій
- `client/widgets/month-table/` — умовні колонки надгодин
- `client/widgets/threshold-widget/`, `client/widgets/buffer-widget/` — параметризація за типом (ті самі формули, інший масив порогів)
- `client/messages/{uk,en,pl,ro}.json` — нові ключі

**Поза межами:** OAuth-реєстрація (Google) не змінюється; вибір типу
відбувається після створення акаунту, на кроці 0 онбордингу — не на самій
формі реєстрації/логіну.

## 4. Модель даних

### `UserSettings` (зміна)

```ts
export type EmploymentType = 'zlecenie' | 'umowa_o_prace';

@Column({ type: 'varchar', default: 'zlecenie' }) employmentType: EmploymentType;
```

### Новий модуль `contract-settings/`

`entities/contract-settings.entity.ts`:
```ts
@Entity('contract_settings')
export class ContractSettings {
  @PrimaryGeneratedColumn('uuid') id: string;
  @OneToOne(() => User, (u) => u.contractSettings, { onDelete: 'CASCADE' })
  @JoinColumn() user: User;

  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer }) grossRate: number;
  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer }) nightBonusRate: number;
  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer }) overtimeDayRate: number;
  @Column({ type: 'numeric', default: 0, transformer: NumericTransformer }) overtimeNightRate: number;

  @OneToMany(() => AkordThreshold, (t) => t.contractSettings, { cascade: true, eager: true })
  akordThresholds: AkordThreshold[];

  @OneToMany(() => CustomBonus, (b) => b.contractSettings, { cascade: true, eager: true })
  customBonuses: CustomBonus[];
}
```

`entities/akord-threshold.entity.ts` — той самий шейп, що й наявний `Threshold`
(`level`, `minValue`, `maxValue`, `rate`), окрема таблиця (FK на `ContractSettings`).

`entities/custom-bonus.entity.ts`:
```ts
@Entity('custom_bonuses')
export class CustomBonus {
  @PrimaryGeneratedColumn('uuid') id: string;
  @ManyToOne(() => ContractSettings, (s) => s.customBonuses, { onDelete: 'CASCADE' })
  contractSettings: ContractSettings;
  @Column() name: string;
  @Column({ type: 'numeric', transformer: NumericTransformer }) amount: number;
  @CreateDateColumn() createdAt: Date;
}
```

`ContractSettings` (з одним стартовим набором `akordThresholds`, за реальним
прикладом користувача) створюється одразу в `UsersService.createWithDefaults`
для КОЖНОГО нового користувача (так само, як зараз `UserSettings`) — уникає
null-перевірок по всьому коду; для zlecenie-користувачів рядок просто не
використовується, поки `employmentType` не зміниться.

`default-contract-settings.ts` — стартові пороги за прикладом користувача
(Próg 0–8): `[0–99.99→0, 100–109.99→0.03, 110–119.99→0.04, 120–129.99→0.046,
130–139.99→0.054, 140–149.99→0.059, 150–164.99→0.0595, 165–179.99→0.0607,
180–999999→0.0616]`; `grossRate`/`nightBonusRate`/`overtimeDayRate`/
`overtimeNightRate` = 0 (користувач вводить свої значення на онбордингу).

### `DailyEntry` (зміна)

```ts
@Column({ type: 'numeric', default: 0, transformer: NumericTransformer }) overtimeDayHours: number;
@Column({ type: 'numeric', default: 0, transformer: NumericTransformer }) overtimeNightHours: number;
```

Обчислюються на upsert (як і зараз `hoursWorked`/`nightHours`), лишаються `0`
для zlecenie-записів (не використовуються далі).

## 5. Розрахунок надгодин (сервер)

Розширення `computeShift(startTime, endTime)` у `shift-time.util.ts`:

```
overtimeMin = max(0, durationMin - 8*60)
// надгодини — це "хвіст" зміни (останні overtimeMin хвилин перед shiftEndMin)
overtimeStartMin = shiftEndMin - overtimeMin

overlapNightStart = max(overtimeStartMin, nightStart)
overlapNightEnd   = min(shiftEndMin, nightEnd)
overtimeNightMin  = max(0, overlapNightEnd - overlapNightStart)
overtimeDayMin    = overtimeMin - overtimeNightMin

overtimeDayHours   = overtimeDayMin / 60
overtimeNightHours = overtimeNightMin / 60
```

Використовує ту саму числову вісь (хвилини від півночі дня зміни, нічне вікно
[1320, 1800)), що й наявний розрахунок `nightHours` — жодної нової концепції
часу, просто ще один перетин інтервалів.

## 6. Розрахунок оплати (сервер)

`calculation.types.ts` — нові типи:
```ts
export interface ContractCalcSettings {
  grossRate: number;
  nightBonusRate: number;
  overtimeDayRate: number;
  overtimeNightRate: number;
  akordThresholds: ThresholdDef[];
}
export interface ContractDailyInput {
  totalValue: number; hoursWorked: number; nightHours: number;
  overtimeDayHours: number; overtimeNightHours: number;
}
export interface ContractDailyResult {
  productivity: number | null; threshold: ThresholdDef | null;
  basePay: number; nightBonus: number; overtimeBonus: number; akordBonus: number; total: number;
}
```
`ContractMonthlyResult` — те саме агреговано + `customBonusesTotal`.

`CalculationService.calculateDailyContract(input, settings)`:
```
basePay        = grossRate * hoursWorked
nightBonus     = nightBonusRate * nightHours
overtimeBonus  = overtimeDayRate*overtimeDayHours + overtimeNightRate*overtimeNightHours
productivity   = hoursWorked > 0 ? totalValue / hoursWorked : null
threshold      = findThreshold(productivity, akordThresholds)   // перевикористання наявного методу
akordBonus     = (threshold?.rate ?? 0) * totalValue
total          = round2(basePay + nightBonus + overtimeBonus + akordBonus)
```

`calculateMonthlyContract(entries, settings, customBonuses)` — той самий
патерн агрегації, що й `calculateMonthly` (сумуємо totals, один змішаний
`productivity`/`threshold` на місяць), плюс:
```
customBonusesTotal = sum(customBonuses.map(b => b.amount))   // один раз на місяць, не за день
monthlyTotal = dailyPartsSummed + customBonusesTotal
```

`calculateWidgets` (буфер/проекція до наступного порогу) перевикористовується
як є для контрактного типу — векторно однакова математика (`totalValue` +
масив порогів), просто на вхід іде `akordThresholds` замість `thresholds`.
Оскільки akord-бонус рахується так само, як `paymentType: 'per_package'`,
окремого нового методу для віджетів не потрібно — приватний метод, що приймає
`(entries, thresholds)`, витягується як спільний хелпер і викликається з
обох публічних шляхів.

`EntriesService`: `toCalcSettings`/еквівалент для контракту — конвертує
`ContractSettings` (numeric-transformer вже дає number) у `ContractCalcSettings`.
Один диспетчер (`employmentType` з `UserSettings`) вирішує, який метод
викликати — єдина точка розгалуження, контролер про це не знає.

## 7. API-контракт

Новий модуль `contract-settings/`, маршрути (`constants/contract-settings.routes.ts`):
- `GET /contract-settings` — повертає `ContractSettings` (з `akordThresholds`, `customBonuses`)
- `PUT /contract-settings` — оновлює rate-поля + повністю замінює `akordThresholds` (як і зараз `thresholds`)
- `POST /contract-settings/bonuses` — `{ name: string, amount: number }` → створює `CustomBonus`
- `DELETE /contract-settings/bonuses/:id` — видаляє один бонус

`UserSettings`: `PUT /settings` тепер приймає також `employmentType` (частина
наявного `UpdateSettingsDto`, необов'язкове поле).

`GET /entries/month` — відповідь для umowa_o_prace-користувачів додатково
містить `overtimeDayHours`/`overtimeNightHours` на кожен день і використовує
`ContractDailyResult`-подібний шейп для `result`.

## 8. Клієнт — дані

`entities/settings/model/types.ts`: додати `EmploymentType` (реекспорт з
серверного розуміння), поле `employmentType` у `UserSettings`/`UpdateSettingsDto`.

Новий слайс `entities/contract-settings/`:
```
entities/contract-settings/
  model/types.ts   ← ContractSettings, CustomBonus, UpdateContractSettingsDto
  api/contract-settings.ts  ← getContractSettings, updateContractSettings,
                                createCustomBonus, deleteCustomBonus
  index.ts
```
Query hooks (TanStack Query) у тому ж `api/`: `useContractSettingsQuery`,
`useUpdateContractSettingsMutation`, `useCreateCustomBonusMutation`,
`useDeleteCustomBonusMutation` — паттерн ідентичний `entities/settings`.

`entities/entry/model/types.ts`: `DailyEntryRow` отримує `overtimeDayHours`/
`overtimeNightHours` (read-only, обчислені сервером — так само, як `nightHours`).

## 9. Клієнт — онбординг і профіль

**Спільний рефакторинг (обов'язковий, щоб не потроїти дублювання):**
Порогова таблиця (grid-розмітка level/min/max/rate з add/remove) зараз
продубльована в `OnboardingWizard` і `ProfileForm` для `thresholds`. Додавання
другого набору порогів (`akordThresholds`) у два ці самі місця означало б
4 копії однієї й тієї ж розмітки. Виносимо її в один спільний
презентаційний компонент `ThresholdsFieldArray` (приймає `namePrefix`,
`fields`, `append`/`remove`, лейбли через пропси) — живе в
`features/onboarding/ui/ThresholdsFieldArray.tsx`, експортується через
`features/onboarding`'s `index.ts`, і використовується як з `thresholds`, так
і з `akordThresholds`, в обох фічах (`onboarding` імпортує напряму,
`profile-form` — через публічний API `onboarding`).

**Онбординг (`OnboardingWizard`):**
- Крок 0 (новий, перший): вибір "Zlecenie" / "Umowa o pracę" — два великі
  `Button`, як і existing toggle-кроки (варіант/дефолт стиль). Записує
  `employmentType` в локальний form-стан.
- `TOTAL_STEPS` стає динамічним залежно від вибору (`zlecenie` → 6 кроків:
  тип + наявні 5; `umowa_o_prace` → 4 кроки: тип, ставка+нічні, надгодини,
  akord-пороги — кастомні премії НЕ включаємо сюди, див. нижче).
- Кроки для `umowa_o_prace`:
  1. Ставка брутto за годину (`grossRate`, обов'язкове, > 0) + доплата за
     нічні (`nightBonusRate`, за замовчуванням 0, без чекбокса-вмикача —
     завжди присутнє поле, 0 = не застосовується)
  2. Доплата за надгодини — денні (`overtimeDayRate`) і нічні
     (`overtimeNightRate`), обидва поля на одному кроці
  3. Таблиця акордових порогів (`ThresholdsFieldArray` з `akordThresholds`,
     передзаповнена дефолтами з §4)
- Кастомні премії НЕ входять в онбординг (це щось, що додається "коли
  завгодно", а не одноразова конфігурація) — керуються тільки в профілі.

**Профіль (`ProfileForm`):**
- Новий перемикач типу вгорі картки налаштувань (Switch/Tabs
  "Zlecenie"/"Umowa o pracę") — зміна `employmentType` через
  `useUpdateSettingsMutation`.
- Секція налаштувань рендериться умовно: existing зміст (measure/payment
  type/night/housing/thresholds) для `zlecenie`, нова секція
  (grossRate/nightBonusRate/overtimeDayRate/overtimeNightRate/akordThresholds
  через `useContractSettingsQuery`+`useUpdateContractSettingsMutation`) для
  `umowa_o_prace`.
- Новий блок "Мої премії" (видимий лише для `umowa_o_prace`): список
  `customBonuses` (назва + сума + кнопка видалити), і форма
  "додати премію" (назва + сума) — окремий невеликий компонент
  `CustomBonusesSection.tsx` в `features/profile-form/ui/`, логіка додавання/
  видалення в `features/profile-form/model/useCustomBonuses.ts`.

## 10. Клієнт — дашборд (widgets)

- `month-table`: дві додаткові колонки (`overtimeDayHours`/`overtimeNightHours`)
  рендеряться лише коли `settings.employmentType === 'umowa_o_prace'`; колонка
  "Разом" показує `total` з `ContractDailyResult`.
- `threshold-widget`: параметризується — приймає масив порогів і поточну
  видайність як пропси (замість читання `settings.thresholds` напряму), тому
  однаково працює і з `thresholds`, і з `akordThresholds`.
- `buffer-widget`: те саме — приймає пороги+прогрес як пропси, працює
  ідентично для обох типів (математика буфера типо-незалежна).
- `earnings-chart`: без змін по суті — і далі малює `total` по днях/місяцях,
  байдуже з якого розрахункового шляху воно прийшло.

## 11. i18n (`uk`, `en`, `pl`, `ro`)

Нові ключі в `onboarding` (крок вибору типу, крок ставки/нічних, крок
надгодин, лейбли akord-порогів) і `profile` (перемикач типу, лейбли
контрактних полів, секція кастомних премій: назва/сума/додати/видалити).
Переклад на всі 4 мови — обов'язково, як і для решти проєкту (не лишати
тільки uk/en).

## 12. Тестування

Server (Jest, co-located `.spec.ts`):
- `shift-time.util.spec.ts` — нові кейси на розбиття надгодин день/ніч
  (зміна рівно 8 год → 0 надгодин; зміна 10 год вдень → 2 год денних
  надгодин; зміна, що заходить у нічне вікно надгодинами → коректний
  night/day split)
- `calculation.service.spec.ts` (новий або розширений) — `calculateDailyContract`
  і `calculateMonthlyContract`: базова ставка, нічна доплата, надгодини
  день/ніч, akord-бонус на межах порогів, кастомні премії один раз на місяць

Client (Vitest):
- `entities/contract-settings` — немає pure calc helpers, тести на
  query/mutation hooks не обов'язкові (тонкі обгортки, як `entities/settings`)
- `features/onboarding/model` — тест на розгалуження кроків за `employmentType`
- `features/profile-form/model/useCustomBonuses.ts` — `renderHook`-тест на
  додавання/видалення бонусу

## 13. Поза межами цієї зміни

- Реєстраційна форма (email/пароль) не змінюється — вибір типу відбувається
  після створення акаунту, на онбордингу.
- Історичні дані про надгодини для вже існуючих записів не перераховуються
  ретроактивно спеціальною міграцією даних — нові колонки просто `0` для
  старих рядків (dev, `synchronize: true`, дані не критичні).
- Дашборд-віджети специфічні лише для zlecenie (проекція "скільки ще треба
  виробити при поточному темпі") лишаються там, де були — без нового
  окремого дизайну під umowa o pracę, akord вже покривається тим самим
  `buffer-widget`.
- Немає версіонування/історії налаштувань — зміна ставки чи видалення
  кастомної премії застосовується і до вже прорахованих минулих місяців при
  перерахунку (той самий принцип, що вже діє для `UserSettings` сьогодні).
