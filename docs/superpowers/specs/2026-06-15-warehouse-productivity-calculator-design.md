# Специфікація: Калькулятор продуктивності та зарплати працівника складу

**Дата:** 2026-06-15
**Статус:** Затверджено до планування

## 1. Огляд

Full-stack застосунок для працівників складів-аутсорсингу, які отримують ЗП
залежно від порогів продуктивності. Користувач веде щоденні записи (бали/пачки,
години, нічні години, житловий бонус), а застосунок рахує денний і місячний
заробіток за індивідуально налаштованою таблицею порогів.

## 2. Технологічний стек

- **Client:** Next.js (App Router) + TypeScript + shadcn/ui + Tailwind CSS +
  next-intl (i18n з locale в URL) + axios + shadcn Charts (Recharts всередині) +
  Framer Motion (делікатні анімації) + Manrope через `next/font` (шрифт).
- **Server:** NestJS + TypeORM + PostgreSQL + Passport (JWT, Google OAuth2,
  Facebook OAuth) + class-validator + @nestjs/config.
- **Інфраструктура:** Docker Compose (postgres + server + client), `.env.example`,
  `README.md`.

### Зафіксовані рішення

- **Валюта:** PLN, одна ставка на поріг (netto / на руки).
- **Місячний підсумок:** варіант 1 — `ставка × усі години/пачки + Σ бонусів`.
- **Запуск:** Docker Compose (локально).
- **Мови:** UK, PL, EN, RO (молдовська = румунська); типово — українська.
- **i18n:** next-intl з locale-routing (`/uk/...`, `/pl/...`, `/en/...`, `/ro/...`).
- **Frontend:** Next.js (заміна початкового React SPA), TypeScript на обох боках.
- **Графіки:** shadcn Charts (Recharts під капотом).
- **Шрифт:** Manrope (сучасний, дуже читабельний, повна кирилиця + діакритика).
- **Анімації:** Framer Motion — делікатні, ненав'язливі.

### Відкинуті альтернативи

- Монорепо з npm workspaces — зайва складність для двох незалежних застосунків.
- JS замість TS на фронті — TS дає спільні типи й менше помилок у розрахунках.
- Chart.js / чистий Recharts — shadcn Charts краще узгоджується з shadcn/ui.
- react-i18next без locale в URL — менш ідіоматично для Next.js App Router.

## 3. Структура проєкту

```
Wydajnik/
├── docker-compose.yml          # postgres + server + client
├── .env.example
├── README.md
├── server/                     # NestJS API
│   ├── src/
│   │   ├── auth/               # AuthModule (JWT + Google + Facebook)
│   │   ├── users/              # UsersModule (+ видалення акаунту / GDPR)
│   │   ├── settings/           # SettingsModule (налаштування + пороги)
│   │   ├── entries/            # EntriesModule (денні записи)
│   │   ├── calculation/        # CalculationService (вся бізнес-логіка)
│   │   ├── common/             # guards, decorators, filters
│   │   └── main.ts
│   ├── .env.example
│   └── package.json
└── client/                     # Next.js (App Router)
    ├── app/
    │   └── [locale]/
    │       ├── page.tsx               # лендинг (вхід/реєстрація)
    │       ├── onboarding/page.tsx
    │       ├── dashboard/page.tsx
    │       ├── log/page.tsx
    │       ├── profile/page.tsx
    │       ├── privacy/page.tsx
    │       └── terms/page.tsx
    ├── components/   # shadcn/ui + власні (таблиця, віджети, chart, мовний перемикач)
    ├── lib/          # axios instance + інтерсептори, auth helpers
    ├── messages/     # uk.json, pl.json, en.json, ro.json
    ├── .env.example
    └── package.json
```

## 4. Модель даних (PostgreSQL / TypeORM)

### User
`id`, `email` (unique), `displayName`, `provider` (local | google | facebook),
`passwordHash` (nullable для OAuth), `googleId` (nullable), `facebookId` (nullable),
`refreshTokenHash` (nullable), `onboardingCompleted` (bool, default false),
`createdAt`.

### UserSettings (1:1 з User)
`userId`, `productivityMeasure` (points | packages), `paymentType`
(per_hour | per_package), `currency` (PLN), `nightBonusEnabled` (bool),
`nightBonusRate` (numeric), `housingBonusEnabled` (bool), `housingBonusAmount`
(numeric), `language` (uk | pl | en | ro).

### Threshold (до 12 на користувача)
`userId`, `level` (int), `minValue` (numeric), `maxValue` (numeric), `rate` (numeric).

### DailyEntry
`userId`, `date` (унікальна на користувача), `totalValue` (бали або пачки),
`hoursWorked` (numeric), `nightHours` (numeric), `housingApplies` (bool),
`createdAt`, `updatedAt`.

**Розраховані поля** (продуктивність, поріг, заробіток) **не зберігаються** —
рахуються на льоту в `CalculationService`, щоб зміна налаштувань або порогів
автоматично перераховувала всю історію.

## 5. Бізнес-логіка (CalculationService)

### Правило одиниць (points vs packages)
- Якщо оплата `per_package` — введене денне число трактується як **пачки**.
- Якщо оплата `per_hour` — як **бали**.
- Продуктивність = `totalValue ÷ hoursWorked` в обох випадках.

### Денний запис
- `продуктивність = totalValue ÷ hoursWorked`
- `поріг` — той, де `minValue ≤ продуктивність ≤ maxValue` (рівень = `level`)
- базовий заробіток:
  - `per_hour`: `rate × hoursWorked`
  - `per_package`: `rate × totalValue`
- `+ нічний бонус = nightHours × nightBonusRate` (якщо `nightBonusEnabled`)
- `+ житловий бонус = housingBonusAmount` (якщо `housingApplies` та `housingBonusEnabled`)

### Місячний підсумок (перерахунок з нуля)
- `місячна продуктивність = Σ totalValue ÷ Σ hoursWorked`
- `місячний поріг → місячна ставка`
- база:
  - `per_hour`: `ставка × Σ годин`
  - `per_package`: `ставка × Σ пачок`
- `+ Σ нічних бонусів + Σ житлових бонусів` за всі дні місяця
- Це **не** проста сума денних заробітків.

### Віджети (dashboard)
- **Поточний поріг:** «Поточний поріг: 157 — Рівень 7» (з місячної продуктивності).
- **Запас балів** (останні 7 днів місяця):
  - у балах: `Σ балів − (minПорогу × Σ годин)`
  - на годину: `місячна продуктивність − minПорогу`
- **Балів до наступного порогу** (останні 7 днів місяця):
  - `(nextMin × Σ годин) − Σ балів`
  - орієнтовно скільки це пачок/годин за середніми денними годинами місяця.

### Граничні випадки
- `hoursWorked = 0` → продуктивність не визначена; запис показується без порогу/заробітку.
- Продуктивність нижча за найнижчий поріг → найнижчий рівень (або нуль, якщо не покрито).
- Продуктивність вища за найвищий поріг → найвищий рівень.
- Порожній місяць → підсумок 0, віджети приховані/нейтральні.

## 6. Auth і безпека

- Локальна реєстрація/вхід: email + пароль (bcrypt).
- **Google OAuth2** та **Facebook OAuth** через Passport.
- **JWT:** короткий access-токен + refresh-токен з ротацією (хеш refresh у БД).
- Axios-інтерсептор на клієнті: при `401` автоматично оновлює access через refresh.
- `JwtAuthGuard` на всіх захищених роутах.
- Усі секрети (DB, OAuth ключі, JWT secret) — у змінних оточення; є `.env.example`.
- **Видалення акаунту (GDPR/RODO):** каскадне видалення
  User → UserSettings → Thresholds → DailyEntries; повне стирання з БД.

## 7. Frontend — сторінки і потік

- `/[locale]` — лендинг: вхід/реєстрація + кнопки Google/Facebook.
- **Онбординг** (перший вхід, `onboardingCompleted = false`): міра продуктивності →
  тип оплати → нічний бонус (так/ні + ставка) → житловий бонус (так/ні + сума) →
  таблиця порогів (до 12). Усі поля з дефолтами (опціональні).
- `/[locale]/dashboard` — таблиця місяця `| Дата | Бали | Поріг | Нічні год. | Заробіток |`,
  рядок **TOTAL** (перерахунок з нуля), віджети, графік (shadcn Charts:
  заробіток + години по днях).
- `/[locale]/log` — додати/редагувати денний запис (дата, totalValue, години,
  нічні години, прапорець житлового бонусу).
- `/[locale]/profile` — перегляд/редагування всіх налаштувань і порогів, зміна мови,
  **видалення акаунту і всіх даних**.
- `/[locale]/privacy`, `/[locale]/terms` — статичні сторінки (4 мови).
- Мовний перемикач у шапці; адаптивна мобільна верстка (Tailwind + shadcn/ui).
- Мова зберігається в налаштуваннях користувача та відображається в URL (next-intl).

### Privacy Policy та Terms — обов'язковий зміст
- Які дані збираються: email, робочі записи, налаштування.
- Дані ніколи не продаються і не передаються третім сторонам.
- Користувач може видалити всі дані будь-коли.
- Сервіс може стати платним у майбутньому з завчасним попередженням.
- Відповідність GDPR / RODO.
- Плейсхолдер контактного email.

## 7.1 Дизайн, анімації та продуктивність

### Візуальний стиль
- Чистий сучасний UI на shadcn/ui + Tailwind: картки, м'які тіні, заокруглення,
  багато повітря між елементами, акуратна типографіка.
- Підтримка світлої та темної тем (перемикач + системна тема).
- Узгоджена палітра (акцентний колір + нейтральні відтінки), консистентні відступи.
- Шрифт **Manrope** через `next/font` (без layout shift, self-hosted, subset
  latin + latin-ext + cyrillic).

### Анімації (Framer Motion)
- Делікатні, ненав'язливі: тривалість 150–250 мс, плавний easing.
- Переходи між сторінками (fade/slide), стаґер появи рядків таблиці місяця.
- Count-up для підсумкових чисел (TOTAL, заробіток).
- Мікровзаємодії: hover/press на кнопках і картках, плавне розкриття діалогів.
- Обов'язково поважати `prefers-reduced-motion` (вимикати анімації за потреби).

### Продуктивність і зручність
- Шрифти через `next/font`; lazy-завантаження компонента графіка.
- Оптимістичні оновлення у `/log` (миттєвий відгук, відкат при помилці).
- Скелетони/плейсхолдери під час завантаження даних.
- Мінімум зайвих залежностей; адаптивна мобільна верстка (mobile-first).
- Доступність: достатній контраст, фокус-стани, читабельні розміри тексту.

## 8. API (NestJS, орієнтовно)

- `AuthModule`: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`,
  `GET /auth/google`, `GET /auth/google/callback`, `GET /auth/facebook`,
  `GET /auth/facebook/callback`, `POST /auth/logout`.
- `UsersModule`: `GET /users/me`, `DELETE /users/me` (GDPR).
- `SettingsModule`: `GET /settings`, `PUT /settings`, `PUT /settings/thresholds`.
- `EntriesModule`: `GET /entries?month=YYYY-MM` (з розрахунками + місячний підсумок),
  `POST /entries`, `PUT /entries/:id`, `DELETE /entries/:id`.

Усі захищені роути — під `JwtAuthGuard`.

## 9. Поза межами (YAGNI)

- Платіжна інтеграція (сервіс лише «може стати платним»).
- Експорт у PDF/Excel.
- Адмін-панель, ролі.
- Push-сповіщення, email-розсилки.
- Аналітика за кілька місяців / порівняння періодів (лише поточний місяць).

## 10. Критерії готовності

- Реєстрація/вхід (локально + Google + Facebook) працюють; JWT refresh оновлює сесію.
- Онбординг створює налаштування і пороги; усе редагується в профілі.
- Денні записи зберігаються; денний і місячний розрахунки відповідають правилам §5.
- Dashboard показує таблицю, TOTAL, віджети і графік.
- 4 мови перемикаються; типово українська.
- Видалення акаунту повністю стирає дані з БД.
- Privacy/Terms містять увесь зміст із §7.
- `docker-compose up` піднімає весь стек; є `.env.example` і README.
