# Відновлення пароля — дизайн

## Проблема

Локальні акаунти (`provider: 'local'`) не мають способу відновити доступ, якщо юзер забув
пароль — лише вручну через БД. Потрібен стандартний флоу "забув пароль → лист із посиланням
→ форма нового пароля", який не ламає існуючий JWT-based auth і не розкриває, чи існує email
в системі.

## Що НЕ вирішуємо

- OAuth-акаунти (`provider: 'google'`) — скидання пароля для них не має сенсу
  (`passwordHash` завжди `null`); ендпоінт мовчки ігнорує такі акаунти, не видаючи помилку.
- Rate-limit per-email (тільки per-IP через наявний `ThrottlerGuard`).
- Історію попередніх паролів / заборону повторного використання.

## Модель даних

`User` (`server/src/users/entities/user.entity.ts`) отримує два нових nullable-поля (нова
TypeORM-міграція):

```ts
passwordResetTokenHash: string | null;
passwordResetTokenExpiresAt: Date | null;
```

Токен зберігається як bcrypt-хеш (той самий підхід, що вже є для `refreshTokenHash`), не
у відкритому вигляді і не в окремій таблиці. Сирий токен (`crypto.randomBytes(32).toString('hex')`)
живе лише в посиланні листа й ніколи не потрапляє в БД.

## Спільний mailer (рефакторинг `contact`)

Зараз `ContactService` (`server/src/contact/contact.service.ts`) сам створює
nodemailer-транспортер у конструкторі — це має стати спільним, бо тепер лист шле і
`auth`-модуль. Виношу:

- `server/src/common/config/mail.config.ts` — перенесено з `contact/mail.config.ts` без змін
  логіки (`required(...)`-фабрика, кидає при старті, якщо `GMAIL_USER`/`GMAIL_APP_PASSWORD`
  не задані).
- `server/src/common/mailer/mailer.service.ts` — `MailerService.sendMail({ to, subject, text, html })`,
  один транспортер на застосунок.
- `server/src/common/mailer/mailer.module.ts` — імпортується в `ContactModule` і `AuthModule`.

`ContactService` переходить на інʼєкцію `MailerService` замість власного транспортера;
поведінка контактної форми не змінюється.

## Серверне API (`auth`)

**`POST /auth/forgot-password { email }`** — `@Public()`, `@Throttle` (3/хв, як
`AUTH_ATTEMPT_THROTTLE`). Завжди повертає `200`, незалежно від результату (анти-enumeration):

1. Шукає юзера по email. Якщо не знайдено, або `provider !== 'local'` — нічого не робить.
2. Інакше: генерує токен, зберігає його bcrypt-хеш + `expiresAt = now + 30хв` через
   `UsersService.setPasswordResetToken(userId, hash, expiresAt)`.
3. Формує посилання `${CLIENT_URL}/reset-password?uid=<userId>&token=<rawToken>`
   (`CLIENT_URL` тим самим способом, що й `redirectAfterAuth` в `auth.controller.ts`).
4. Шле лист через `MailerService` (шаблон нижче).

**`POST /auth/reset-password { uid, token, newPassword }`** — `@Public()`, `@Throttle`
(5/хв). `ResetPasswordDto`: `uid` (`@IsUUID()`), `token` (`@IsString()`), `newPassword`
(`@MinLength(8)`).

1. `UsersService.findById(uid)`; якщо нема `passwordResetTokenHash`/`ExpiresAt`, або
   `expiresAt < now`, або `bcrypt.compare(token, hash)` не збігається — `BadRequestException`
   ("посилання недійсне або протухло").
2. Інакше: хешує `newPassword` → `passwordHash`; чистить `passwordResetTokenHash`/`ExpiresAt`;
   **чистить `refreshTokenHash`** (розлогінює всі активні сесії — узгоджено з юзером).

`AUTH_ROUTES` (`auth/constants/auth.routes.ts`) отримує `FORGOT_PASSWORD: 'forgot-password'`,
`RESET_PASSWORD: 'reset-password'`.

## Лист

`server/src/auth/reset-password-mail.template.ts` — та сама візуальна "картка", що й
`contact/contact-mail.template.ts` (шапка, білий контент-блок, футер), з кнопкою-посиланням
на `resetLink`, приміткою "посилання дійсне 30 хвилин" і "якщо це не ви — просто ігноруйте
лист".

## Клієнтська частина

**Запит скидання (в наявній `AuthDialog`):**

- `useAuthTabs.ts`: `tab` розширюється до `'login' | 'register' | 'forgot-password'`.
  Новий `forgotPasswordForm` (zod: тільки `email`) + `handleForgotPassword`, що викликає
  `useForgotPasswordMutation` і завжди показує один і той самий toast (незалежно від
  результату), потім `setTab('login')`.
- `LoginTabPanel.tsx`: лінк-кнопка "Забули пароль?" під полем пароля, новий проп
  `onForgotPasswordClick`.
- Нова `ForgotPasswordTabPanel.tsx`: поле email, кнопка сабміту, лінк "Назад до входу".
  Рендериться в `LoginRegisterCard.tsx` як третій `TabsContent` (значення `'forgot-password'`
  не має власного `TabsTrigger` — переключення лише програмне).
- `features/auth-login/api/auth.ts`: `forgotPassword({ email })`,
  `resetPassword({ uid, token, newPassword })`.
- `features/auth-login/model/useForgotPasswordMutation.ts`,
  `useResetPasswordMutation.ts` — за зразком `useLoginMutation.ts`.

**Саме скидання (перехід із листа):**

- `app/[locale]/reset-password/page.tsx` — тонка сторінка, рендерить `<ResetPassword />`
  (за зразком `app/[locale]/auth/callback/page.tsx` → `widgets/auth-callback`).
- `widgets/reset-password/ui/ResetPassword.tsx` — `'use client'`, читає `uid`/`token` з
  `useSearchParams()`. Якщо відсутні — повідомлення "недійсне посилання". Інакше рендерить
  `ResetPasswordForm` (контейнер `mx-auto flex max-w-2xl flex-col gap-4 py-4` + `Card`, як на
  `/contact`).
- `features/auth-login/ui/ResetPasswordForm.tsx` + `model/useResetPasswordForm.ts`: поля
  "новий пароль" / "підтвердіть пароль" (`PasswordInput`, як у логіні), проп `uid`+`token`.
  Сабміт → `useResetPasswordMutation`; успіх → toast + `router.replace('/')`; помилка → toast
  "посилання недійсне або протухло, запросіть нове".
- `features/auth-login/model/schema.ts`: `createForgotPasswordSchema(tv)` (`email`),
  `createResetPasswordSchema(tv)` (`password` — `MinLength(8)`, `confirmPassword`, `.refine`
  на збіг з `path: ['confirmPassword']`, повідомлення `validation.passwordMismatch`).

## i18n

- `validation.passwordMismatch` — новий ключ (усі 4 локалі).
- `landing.*` — для форм у діалозі: `forgotPasswordLink`, `forgotPasswordTitle`,
  `forgotPasswordSubtitle`, `forgotPasswordButton`, `forgotPasswordSuccess`, `backToLogin`
  (переюзає наявні `landing.email`/`emailPlaceholder`).
- `auth.*` — для сторінки скидання (той самий неймспейс, що вже юзає `auth-callback`):
  `resetPasswordTitle`, `resetPasswordSubtitle`, `newPassword`, `confirmPassword`,
  `resetPasswordButton`, `resetPasswordSuccess`, `resetPasswordError` (сабміт форми не
  пройшов — токен протух/невалідний), `invalidResetLink` (у query взагалі немає `uid`/`token`
  — форма навіть не рендериться).

## Тестування

- **Сервер** (`auth.service.spec.ts`): `forgotPassword` — не кидає на неіснуючий email/
  google-акаунт, зберігає хеш+expiry для local-акаунта; `resetPassword` — успішний кейс
  (чистить токен і `refreshTokenHash`), протухлий токен, невірний токен, неіснуючий `uid`.
- **Клієнт** (`useAuthTabs.test.ts` або новий `useForgotPassword.test.ts`): перемикання
  табів, виклик мутації, toast завжди показується. Новий `useResetPasswordForm.test.ts`:
  валідація збігу паролів, успіх → редірект, помилка → toast.
- Ручна перевірка (`/verify`) повного флоу: forgot → лист (реально надійде на Gmail) →
  клік по посиланню → сторінка → новий пароль → логін під новим паролем → стара сесія
  розлогінена.
