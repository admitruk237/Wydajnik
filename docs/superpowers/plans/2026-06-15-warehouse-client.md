# Warehouse Productivity Client (Next.js) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Next.js (App Router) + TypeScript client for the warehouse-worker productivity & salary calculator: locale-routed (uk/pl/en/ro, default uk) pages for landing/auth, OAuth callback, onboarding wizard, dashboard (table + widgets + chart), daily entry log, profile/settings, and static privacy/terms pages. The client talks exclusively to the NestJS API described in `2026-06-15-warehouse-server.md` via an axios instance with JWT access/refresh handling.

**Architecture:** App Router with a single dynamic `[locale]` segment driven by `next-intl` middleware (locale prefix always in the URL, default `uk`). A small `lib/` layer holds the axios instance + interceptors, an `AuthContext` (in-memory access token + localStorage refresh token), and pure calculation/format helpers (unit-tested with Vitest). UI is shadcn/ui + Tailwind, Manrope via `next/font`, dark/light via `next-themes`, subtle Framer Motion transitions respecting `prefers-reduced-motion`. The dashboard chart uses shadcn Charts (Recharts).

**Tech Stack:** Next.js 14 (App Router) + TypeScript, Tailwind CSS, shadcn/ui, next-intl, axios, Framer Motion, next-themes, Recharts (via shadcn chart), Manrope (`next/font/google`), Vitest + Testing Library (for pure logic units only).

**API contract (from server plan, do not change):**
- `POST /auth/register {email,password,displayName?}` -> `{accessToken, refreshToken}`
- `POST /auth/login {email,password}` -> `{accessToken, refreshToken}`
- `POST /auth/refresh` (Bearer refreshToken) -> `{accessToken, refreshToken}`
- `POST /auth/logout` (Bearer access)
- `GET /auth/google`, `GET /auth/facebook` -> browser redirect to `${CLIENT_URL}/auth/callback?access=...&refresh=...`
- `GET /users/me` -> `{id,email,displayName,provider,onboardingCompleted}`
- `DELETE /users/me` -> 204
- `GET /settings` -> `UserSettings` (`productivityMeasure, paymentType, currency, nightBonusEnabled, nightBonusRate, housingBonusEnabled, housingBonusAmount, language, thresholds[]`)
- `PUT /settings` (partial `UpdateSettingsDto`, thresholds up to 12)
- `POST /settings/complete-onboarding` -> `{onboardingCompleted:true}`
- `GET /entries?month=YYYY-MM` -> `{days[], monthly, widgets}`
- `POST /entries {date,totalValue,hoursWorked,nightHours?,housingApplies?}` (upsert by date)
- `DELETE /entries/:id` -> 204

---

## File Structure

```
client/
├── app/
│   ├── globals.css
│   ├── layout.tsx                     # root layout (html/body, fonts placeholder)
│   └── [locale]/
│       ├── layout.tsx                 # locale layout: NextIntlClientProvider, ThemeProvider, AuthProvider, Header
│       ├── page.tsx                   # landing: login/register + OAuth buttons
│       ├── auth/
│       │   └── callback/page.tsx      # reads ?access=&refresh=, stores tokens, redirects
│       ├── onboarding/page.tsx        # multi-step wizard
│       ├── dashboard/page.tsx         # month table + widgets + chart
│       ├── log/page.tsx               # add/edit daily entry
│       ├── profile/page.tsx           # settings + thresholds + language + delete account
│       ├── privacy/page.tsx
│       └── terms/page.tsx
├── components/
│   ├── ui/                            # shadcn/ui generated components
│   ├── header.tsx
│   ├── language-switcher.tsx
│   ├── theme-toggle.tsx
│   ├── theme-provider.tsx
│   ├── oauth-buttons.tsx
│   ├── month-table.tsx
│   ├── totals-row.tsx
│   ├── threshold-widget.tsx
│   ├── buffer-widget.tsx
│   ├── earnings-chart.tsx
│   ├── entry-form.tsx
│   ├── onboarding-wizard.tsx
│   ├── profile-form.tsx
│   ├── delete-account-dialog.tsx
│   └── count-up.tsx
├── lib/
│   ├── api/
│   │   ├── client.ts                  # axios instance + interceptors
│   │   ├── auth.ts                    # auth endpoints
│   │   ├── users.ts                   # users endpoints
│   │   ├── settings.ts                # settings endpoints
│   │   └── entries.ts                 # entries endpoints
│   ├── auth/
│   │   ├── token-store.ts             # in-memory access + localStorage refresh
│   │   └── auth-context.tsx           # AuthProvider + useAuth
│   ├── format.ts                      # currency/number formatting (tested)
│   ├── month.ts                       # last-7-days-of-month helper (tested)
│   └── types.ts                       # shared API types
├── i18n/
│   ├── routing.ts                     # next-intl routing config (locales, default)
│   ├── navigation.ts                  # typed Link/redirect/usePathname/useRouter
│   └── request.ts                     # next-intl request config (loads messages)
├── messages/
│   ├── uk.json
│   ├── pl.json
│   ├── en.json
│   └── ro.json
├── middleware.ts                      # next-intl middleware
├── lib/format.test.ts                 # vitest
├── lib/month.test.ts                  # vitest
├── vitest.config.ts
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── components.json                    # shadcn config
├── tsconfig.json
├── package.json
├── Dockerfile
├── .env.example
└── .gitignore
```

---

## i18n Key List (shared across uk/pl/en/ro)

All message files share this exact key shape. Namespaces: `common`, `landing`, `auth`, `onboarding`, `dashboard`, `log`, `profile`, `legal`, `nav`.

```
common.appName
common.loading
common.save
common.cancel
common.continue
common.back
common.finish
common.delete
common.edit
common.add
common.yes
common.no
common.error
common.required
common.optional
common.currencySuffix
common.points
common.packages
common.hours
common.level

nav.dashboard
nav.log
nav.profile
nav.logout
nav.login

landing.title
landing.subtitle
landing.loginTab
landing.registerTab
landing.email
landing.password
landing.displayName
landing.loginButton
landing.registerButton
landing.orContinueWith
landing.googleButton
landing.facebookButton
landing.loginError
landing.registerError

auth.callbackProcessing
auth.callbackError

onboarding.title
onboarding.step
onboarding.stepOf
onboarding.measureTitle
onboarding.measureDescription
onboarding.measurePoints
onboarding.measurePackages
onboarding.paymentTitle
onboarding.paymentDescription
onboarding.paymentPerHour
onboarding.paymentPerPackage
onboarding.nightBonusTitle
onboarding.nightBonusDescription
onboarding.nightBonusEnabled
onboarding.nightBonusRate
onboarding.housingBonusTitle
onboarding.housingBonusDescription
onboarding.housingBonusEnabled
onboarding.housingBonusAmount
onboarding.thresholdsTitle
onboarding.thresholdsDescription
onboarding.thresholdLevel
onboarding.thresholdMin
onboarding.thresholdMax
onboarding.thresholdRate
onboarding.addThreshold
onboarding.removeThreshold
onboarding.maxThresholdsReached
onboarding.finishButton

dashboard.title
dashboard.monthSwitcher
dashboard.tableDate
dashboard.tablePoints
dashboard.tableThreshold
dashboard.tableNightHours
dashboard.tableEarnings
dashboard.total
dashboard.noEntries
dashboard.currentThreshold
dashboard.currentThresholdLevel
dashboard.avgDailyHours
dashboard.pointsBuffer
dashboard.pointsBufferPerHour
dashboard.pointsToNext
dashboard.estimatedUnitsToNext
dashboard.last7DaysNote
dashboard.chartTitle
dashboard.chartEarnings
dashboard.chartHours
dashboard.editEntry
dashboard.noThreshold

log.title
log.date
log.totalValue
log.totalValuePoints
log.totalValuePackages
log.hoursWorked
log.nightHours
log.housingApplies
log.saveButton
log.saveSuccess
log.saveError
log.deleteButton
log.deleteConfirm

profile.title
profile.accountSection
profile.email
profile.displayName
profile.provider
profile.settingsSection
profile.measureLabel
profile.paymentLabel
profile.nightBonusLabel
profile.nightBonusRateLabel
profile.housingBonusLabel
profile.housingBonusAmountLabel
profile.thresholdsSection
profile.languageSection
profile.saveButton
profile.saveSuccess
profile.saveError
profile.dangerZone
profile.deleteAccountButton
profile.deleteConfirmTitle
profile.deleteConfirmDescription
profile.deleteConfirmButton

legal.privacyTitle
legal.termsTitle
legal.privacyIntro
legal.dataCollected
legal.dataCollectedList
legal.noSelling
legal.deleteAnytime
legal.futurePricing
legal.gdpr
legal.contact
legal.termsIntro
legal.termsUsage
legal.termsAccounts
legal.termsLiability
legal.lastUpdated
```

---

## Task 0: Scaffold the Next.js project

**Files:**
- Create: `client/package.json`, `client/tsconfig.json`, `client/next.config.mjs`, `client/postcss.config.mjs`, `client/tailwind.config.ts`, `client/.gitignore`, `client/.env.example`, `client/app/globals.css`, `client/vitest.config.ts`

- [ ] **Step 1: Create package.json**

Create `client/package.json`:

```json
{
  "name": "warehouse-client",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@radix-ui/react-checkbox": "^1.1.4",
    "@radix-ui/react-dialog": "^1.1.6",
    "@radix-ui/react-label": "^2.1.2",
    "@radix-ui/react-select": "^2.1.6",
    "@radix-ui/react-slot": "^1.1.2",
    "@radix-ui/react-switch": "^1.1.3",
    "@radix-ui/react-tabs": "^1.1.3",
    "axios": "^1.7.9",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "framer-motion": "^11.18.2",
    "lucide-react": "^0.474.0",
    "next": "^14.2.21",
    "next-intl": "^3.26.3",
    "next-themes": "^0.4.4",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "recharts": "^2.15.0",
    "tailwind-merge": "^2.6.0",
    "tailwindcss-animate": "^1.0.7"
  },
  "devDependencies": {
    "@testing-library/react": "^16.2.0",
    "@types/node": "^20.17.16",
    "@types/react": "^18.3.18",
    "@types/react-dom": "^18.3.5",
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "eslint": "^8.57.1",
    "eslint-config-next": "^14.2.21",
    "jsdom": "^25.0.1",
    "postcss": "^8.5.1",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.7.3",
    "vitest": "^2.1.8"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

Create `client/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts"
  ],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 3: Create next.config.mjs**

Create `client/next.config.mjs`:

```js
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

export default withNextIntl(nextConfig);
```

- [ ] **Step 4: Create postcss.config.mjs and tailwind.config.ts**

Create `client/postcss.config.mjs`:

```js
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

Create `client/tailwind.config.ts`:

```ts
import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: {
        '2xl': '1280px',
      },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['var(--font-manrope)'],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
```

- [ ] **Step 5: Create globals.css with shadcn theme tokens**

Create `client/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222 47% 11%;
    --card: 0 0% 100%;
    --card-foreground: 222 47% 11%;
    --popover: 0 0% 100%;
    --popover-foreground: 222 47% 11%;
    --primary: 221 83% 53%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96%;
    --secondary-foreground: 222 47% 11%;
    --muted: 210 40% 96%;
    --muted-foreground: 215 16% 47%;
    --accent: 210 40% 96%;
    --accent-foreground: 222 47% 11%;
    --destructive: 0 84% 60%;
    --destructive-foreground: 210 40% 98%;
    --border: 214 32% 91%;
    --input: 214 32% 91%;
    --ring: 221 83% 53%;
    --radius: 0.75rem;
  }

  .dark {
    --background: 222 47% 11%;
    --foreground: 210 40% 98%;
    --card: 222 47% 14%;
    --card-foreground: 210 40% 98%;
    --popover: 222 47% 11%;
    --popover-foreground: 210 40% 98%;
    --primary: 217 91% 60%;
    --primary-foreground: 222 47% 11%;
    --secondary: 217 33% 17%;
    --secondary-foreground: 210 40% 98%;
    --muted: 217 33% 17%;
    --muted-foreground: 215 20% 65%;
    --accent: 217 33% 17%;
    --accent-foreground: 210 40% 98%;
    --destructive: 0 63% 31%;
    --destructive-foreground: 210 40% 98%;
    --border: 217 33% 20%;
    --input: 217 33% 20%;
    --ring: 217 91% 60%;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

- [ ] **Step 6: Create .gitignore and .env.example**

Create `client/.gitignore`:

```
node_modules
.next
out
dist
.env
.env.local
*.log
```

Create `client/.env.example`:

```
# Base URL of the NestJS API
NEXT_PUBLIC_API_URL=http://localhost:4000
```

- [ ] **Step 7: Create vitest.config.ts**

Create `client/vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
```

- [ ] **Step 8: Install dependencies**

Run: `cd client && npm install`
Expected: `node_modules` created, no peer-dependency errors that block install.

- [ ] **Step 9: Commit**

```bash
git add client/package.json client/tsconfig.json client/next.config.mjs client/postcss.config.mjs client/tailwind.config.ts client/app/globals.css client/.gitignore client/.env.example client/vitest.config.ts
git commit -m "chore(client): scaffold Next.js project with Tailwind and Vitest"
```

---

## Task 1: next-intl routing, middleware, and message files

**Files:**
- Create: `client/i18n/routing.ts`, `client/i18n/navigation.ts`, `client/i18n/request.ts`, `client/middleware.ts`
- Create: `client/messages/uk.json`, `client/messages/pl.json`, `client/messages/en.json`, `client/messages/ro.json`

- [ ] **Step 1: Create the routing config**

Create `client/i18n/routing.ts`:

```ts
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['uk', 'pl', 'en', 'ro'],
  defaultLocale: 'uk',
});

export type AppLocale = (typeof routing.locales)[number];
```

- [ ] **Step 2: Create typed navigation helpers**

Create `client/i18n/navigation.ts`:

```ts
import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
```

- [ ] **Step 3: Create the request config**

Create `client/i18n/request.ts`:

```ts
import { getRequestConfig } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
```

- [ ] **Step 4: Create the middleware**

Create `client/middleware.ts`:

```ts
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

export default createMiddleware(routing);

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
```

- [ ] **Step 5: Create the uk.json message file (canonical, default locale)**

Create `client/messages/uk.json`:

```json
{
  "common": {
    "appName": "Wydajnik",
    "loading": "Завантаження...",
    "save": "Зберегти",
    "cancel": "Скасувати",
    "continue": "Далі",
    "back": "Назад",
    "finish": "Завершити",
    "delete": "Видалити",
    "edit": "Редагувати",
    "add": "Додати",
    "yes": "Так",
    "no": "Ні",
    "error": "Сталася помилка. Спробуйте ще раз.",
    "required": "Обов'язкове поле",
    "optional": "необов'язково",
    "currencySuffix": "PLN",
    "points": "балів",
    "packages": "пачок",
    "hours": "год",
    "level": "Рівень"
  },
  "nav": {
    "dashboard": "Дашборд",
    "log": "Записи",
    "profile": "Профіль",
    "logout": "Вийти",
    "login": "Увійти"
  },
  "landing": {
    "title": "Калькулятор продуктивності складу",
    "subtitle": "Веди облік балів, годин і бонусів — отримуй точний розрахунок ЗП.",
    "loginTab": "Вхід",
    "registerTab": "Реєстрація",
    "email": "Електронна пошта",
    "password": "Пароль",
    "displayName": "Ім'я (необов'язково)",
    "loginButton": "Увійти",
    "registerButton": "Зареєструватися",
    "orContinueWith": "або продовжити з",
    "googleButton": "Увійти через Google",
    "facebookButton": "Увійти через Facebook",
    "loginError": "Не вдалося увійти. Перевірте email і пароль.",
    "registerError": "Не вдалося зареєструватися. Можливо, email вже використовується."
  },
  "auth": {
    "callbackProcessing": "Виконується вхід...",
    "callbackError": "Не вдалося завершити вхід. Спробуйте ще раз."
  },
  "onboarding": {
    "title": "Налаштування акаунту",
    "step": "Крок",
    "stepOf": "Крок {current} з {total}",
    "measureTitle": "Як вимірюється продуктивність?",
    "measureDescription": "Оберіть, у чому вимірюється ваша денна виробка.",
    "measurePoints": "Балах",
    "measurePackages": "Пачках",
    "paymentTitle": "Як нараховується оплата?",
    "paymentDescription": "Оберіть базу для розрахунку ставки.",
    "paymentPerHour": "За годину",
    "paymentPerPackage": "За пачку",
    "nightBonusTitle": "Нічний бонус",
    "nightBonusDescription": "Чи отримуєте ви доплату за нічні години?",
    "nightBonusEnabled": "Нараховувати нічний бонус",
    "nightBonusRate": "Ставка за нічну годину (PLN)",
    "housingBonusTitle": "Житловий бонус",
    "housingBonusDescription": "Чи отримуєте ви доплату за житло?",
    "housingBonusEnabled": "Нараховувати житловий бонус",
    "housingBonusAmount": "Сума житлового бонусу за день (PLN)",
    "thresholdsTitle": "Таблиця порогів продуктивності",
    "thresholdsDescription": "Додайте до 12 порогів: рівень, діапазон продуктивності та ставка за нього.",
    "thresholdLevel": "Рівень",
    "thresholdMin": "Мін.",
    "thresholdMax": "Макс.",
    "thresholdRate": "Ставка (PLN)",
    "addThreshold": "Додати рівень",
    "removeThreshold": "Видалити",
    "maxThresholdsReached": "Досягнуто максимум 12 рівнів",
    "finishButton": "Завершити налаштування"
  },
  "dashboard": {
    "title": "Дашборд",
    "monthSwitcher": "Місяць",
    "tableDate": "Дата",
    "tablePoints": "Бали",
    "tableThreshold": "Поріг",
    "tableNightHours": "Нічні год.",
    "tableEarnings": "Заробіток",
    "total": "ВСЬОГО",
    "noEntries": "Немає записів за цей місяць.",
    "currentThreshold": "Поточний поріг",
    "currentThresholdLevel": "Поточний поріг: {value} — Рівень {level}",
    "avgDailyHours": "Середньо годин на день",
    "pointsBuffer": "Запас балів",
    "pointsBufferPerHour": "Запас балів на годину",
    "pointsToNext": "Балів до наступного порогу",
    "estimatedUnitsToNext": "Орієнтовно одиниць до наступного порогу",
    "last7DaysNote": "Віджети запасу показуються в останні 7 днів місяця",
    "chartTitle": "Заробіток і години по днях",
    "chartEarnings": "Заробіток (PLN)",
    "chartHours": "Години",
    "editEntry": "Редагувати",
    "noThreshold": "—"
  },
  "log": {
    "title": "Денний запис",
    "date": "Дата",
    "totalValue": "Бали/пачки за день",
    "totalValuePoints": "Кількість балів",
    "totalValuePackages": "Кількість пачок",
    "hoursWorked": "Відпрацьовані години",
    "nightHours": "Нічні години",
    "housingApplies": "Застосувати житловий бонус за цей день",
    "saveButton": "Зберегти запис",
    "saveSuccess": "Запис збережено",
    "saveError": "Не вдалося зберегти запис",
    "deleteButton": "Видалити запис",
    "deleteConfirm": "Видалити цей запис? Цю дію не можна скасувати."
  },
  "profile": {
    "title": "Профіль",
    "accountSection": "Акаунт",
    "email": "Електронна пошта",
    "displayName": "Ім'я",
    "provider": "Спосіб входу",
    "settingsSection": "Налаштування розрахунку",
    "measureLabel": "Міра продуктивності",
    "paymentLabel": "Тип оплати",
    "nightBonusLabel": "Нічний бонус",
    "nightBonusRateLabel": "Ставка за нічну годину (PLN)",
    "housingBonusLabel": "Житловий бонус",
    "housingBonusAmountLabel": "Сума житлового бонусу (PLN)",
    "thresholdsSection": "Пороги продуктивності",
    "languageSection": "Мова інтерфейсу",
    "saveButton": "Зберегти зміни",
    "saveSuccess": "Налаштування збережено",
    "saveError": "Не вдалося зберегти налаштування",
    "dangerZone": "Небезпечна зона",
    "deleteAccountButton": "Видалити акаунт і всі дані",
    "deleteConfirmTitle": "Видалити акаунт?",
    "deleteConfirmDescription": "Усі ваші дані (записи, налаштування, пороги) буде остаточно видалено. Цю дію неможливо скасувати.",
    "deleteConfirmButton": "Так, видалити назавжди"
  },
  "legal": {
    "privacyTitle": "Політика конфіденційності",
    "termsTitle": "Умови використання",
    "privacyIntro": "Ця політика описує, які дані ми збираємо та як ми їх використовуємо.",
    "dataCollected": "Які дані ми збираємо",
    "dataCollectedList": "Електронна пошта (для входу та зв'язку); ваші робочі записи (бали/пачки, години, нічні години, житловий бонус); налаштування розрахунку (пороги, ставки, мова).",
    "noSelling": "Ми ніколи не продаємо та не передаємо ваші дані третім сторонам.",
    "deleteAnytime": "Ви можете видалити всі свої дані будь-коли у розділі «Профіль».",
    "futurePricing": "Сервіс наразі безкоштовний, але в майбутньому може стати платним — про це ми повідомимо заздалегідь.",
    "gdpr": "Ми дотримуємося вимог GDPR та RODO щодо захисту персональних даних.",
    "contact": "Питання щодо даних: contact@example.com",
    "termsIntro": "Користуючись цим сервісом, ви погоджуєтеся з наведеними нижче умовами.",
    "termsUsage": "Сервіс надається «як є» для особистого обліку продуктивності та орієнтовного розрахунку зарплати. Розрахунки є орієнтовними та не є юридично зобов'язуючими.",
    "termsAccounts": "Ви відповідаєте за збереження доступу до свого акаунту та достовірність введених даних.",
    "termsLiability": "Ми не несемо відповідальності за розбіжності між розрахунками сервісу та фактичною заробітною платою.",
    "lastUpdated": "Останнє оновлення: червень 2026"
  }
}
```

- [ ] **Step 6: Create pl.json (Polish translation, identical key shape)**

Create `client/messages/pl.json`:

```json
{
  "common": {
    "appName": "Wydajnik",
    "loading": "Wczytywanie...",
    "save": "Zapisz",
    "cancel": "Anuluj",
    "continue": "Dalej",
    "back": "Wstecz",
    "finish": "Zakończ",
    "delete": "Usuń",
    "edit": "Edytuj",
    "add": "Dodaj",
    "yes": "Tak",
    "no": "Nie",
    "error": "Wystąpił błąd. Spróbuj ponownie.",
    "required": "Pole wymagane",
    "optional": "opcjonalnie",
    "currencySuffix": "PLN",
    "points": "punktów",
    "packages": "paczek",
    "hours": "godz",
    "level": "Poziom"
  },
  "nav": {
    "dashboard": "Panel",
    "log": "Wpisy",
    "profile": "Profil",
    "logout": "Wyloguj",
    "login": "Zaloguj"
  },
  "landing": {
    "title": "Kalkulator wydajności magazynu",
    "subtitle": "Rejestruj punkty, godziny i bonusy — otrzymuj dokładne wyliczenie wynagrodzenia.",
    "loginTab": "Logowanie",
    "registerTab": "Rejestracja",
    "email": "Adres e-mail",
    "password": "Hasło",
    "displayName": "Imię (opcjonalnie)",
    "loginButton": "Zaloguj się",
    "registerButton": "Zarejestruj się",
    "orContinueWith": "lub kontynuuj z",
    "googleButton": "Zaloguj się przez Google",
    "facebookButton": "Zaloguj się przez Facebook",
    "loginError": "Nie udało się zalogować. Sprawdź e-mail i hasło.",
    "registerError": "Nie udało się zarejestrować. Ten e-mail może być już używany."
  },
  "auth": {
    "callbackProcessing": "Logowanie w toku...",
    "callbackError": "Nie udało się zakończyć logowania. Spróbuj ponownie."
  },
  "onboarding": {
    "title": "Konfiguracja konta",
    "step": "Krok",
    "stepOf": "Krok {current} z {total}",
    "measureTitle": "Jak mierzona jest wydajność?",
    "measureDescription": "Wybierz, w czym wyrażana jest Twoja dzienna produkcja.",
    "measurePoints": "Punktach",
    "measurePackages": "Paczkach",
    "paymentTitle": "Jak naliczane jest wynagrodzenie?",
    "paymentDescription": "Wybierz podstawę obliczania stawki.",
    "paymentPerHour": "Za godzinę",
    "paymentPerPackage": "Za paczkę",
    "nightBonusTitle": "Dodatek nocny",
    "nightBonusDescription": "Czy otrzymujesz dopłatę za godziny nocne?",
    "nightBonusEnabled": "Naliczaj dodatek nocny",
    "nightBonusRate": "Stawka za godzinę nocną (PLN)",
    "housingBonusTitle": "Dodatek mieszkaniowy",
    "housingBonusDescription": "Czy otrzymujesz dopłatę za zakwaterowanie?",
    "housingBonusEnabled": "Naliczaj dodatek mieszkaniowy",
    "housingBonusAmount": "Kwota dodatku mieszkaniowego za dzień (PLN)",
    "thresholdsTitle": "Tabela progów wydajności",
    "thresholdsDescription": "Dodaj do 12 progów: poziom, zakres wydajności i stawkę.",
    "thresholdLevel": "Poziom",
    "thresholdMin": "Min.",
    "thresholdMax": "Maks.",
    "thresholdRate": "Stawka (PLN)",
    "addThreshold": "Dodaj poziom",
    "removeThreshold": "Usuń",
    "maxThresholdsReached": "Osiągnięto maksimum 12 poziomów",
    "finishButton": "Zakończ konfigurację"
  },
  "dashboard": {
    "title": "Panel",
    "monthSwitcher": "Miesiąc",
    "tableDate": "Data",
    "tablePoints": "Punkty",
    "tableThreshold": "Próg",
    "tableNightHours": "Godz. nocne",
    "tableEarnings": "Zarobek",
    "total": "SUMA",
    "noEntries": "Brak wpisów w tym miesiącu.",
    "currentThreshold": "Aktualny próg",
    "currentThresholdLevel": "Aktualny próg: {value} — Poziom {level}",
    "avgDailyHours": "Średnio godzin dziennie",
    "pointsBuffer": "Zapas punktów",
    "pointsBufferPerHour": "Zapas punktów na godzinę",
    "pointsToNext": "Punktów do następnego progu",
    "estimatedUnitsToNext": "Szacowane jednostki do następnego progu",
    "last7DaysNote": "Widżety zapasu pokazywane są w ostatnie 7 dni miesiąca",
    "chartTitle": "Zarobek i godziny dziennie",
    "chartEarnings": "Zarobek (PLN)",
    "chartHours": "Godziny",
    "editEntry": "Edytuj",
    "noThreshold": "—"
  },
  "log": {
    "title": "Wpis dzienny",
    "date": "Data",
    "totalValue": "Punkty/paczki dziennie",
    "totalValuePoints": "Liczba punktów",
    "totalValuePackages": "Liczba paczek",
    "hoursWorked": "Przepracowane godziny",
    "nightHours": "Godziny nocne",
    "housingApplies": "Zastosuj dodatek mieszkaniowy dla tego dnia",
    "saveButton": "Zapisz wpis",
    "saveSuccess": "Wpis zapisany",
    "saveError": "Nie udało się zapisać wpisu",
    "deleteButton": "Usuń wpis",
    "deleteConfirm": "Usunąć ten wpis? Tej operacji nie można odwrócić."
  },
  "profile": {
    "title": "Profil",
    "accountSection": "Konto",
    "email": "Adres e-mail",
    "displayName": "Imię",
    "provider": "Metoda logowania",
    "settingsSection": "Ustawienia obliczeń",
    "measureLabel": "Miara wydajności",
    "paymentLabel": "Typ wynagrodzenia",
    "nightBonusLabel": "Dodatek nocny",
    "nightBonusRateLabel": "Stawka za godzinę nocną (PLN)",
    "housingBonusLabel": "Dodatek mieszkaniowy",
    "housingBonusAmountLabel": "Kwota dodatku mieszkaniowego (PLN)",
    "thresholdsSection": "Progi wydajności",
    "languageSection": "Język interfejsu",
    "saveButton": "Zapisz zmiany",
    "saveSuccess": "Ustawienia zapisane",
    "saveError": "Nie udało się zapisać ustawień",
    "dangerZone": "Strefa niebezpieczna",
    "deleteAccountButton": "Usuń konto i wszystkie dane",
    "deleteConfirmTitle": "Usunąć konto?",
    "deleteConfirmDescription": "Wszystkie Twoje dane (wpisy, ustawienia, progi) zostaną trwale usunięte. Tej operacji nie można odwrócić.",
    "deleteConfirmButton": "Tak, usuń na zawsze"
  },
  "legal": {
    "privacyTitle": "Polityka prywatności",
    "termsTitle": "Warunki korzystania",
    "privacyIntro": "Ta polityka opisuje, jakie dane zbieramy i jak je wykorzystujemy.",
    "dataCollected": "Jakie dane zbieramy",
    "dataCollectedList": "Adres e-mail (do logowania i kontaktu); Twoje wpisy robocze (punkty/paczki, godziny, godziny nocne, dodatek mieszkaniowy); ustawienia obliczeń (progi, stawki, język).",
    "noSelling": "Nigdy nie sprzedajemy ani nie przekazujemy Twoich danych stronom trzecim.",
    "deleteAnytime": "Możesz usunąć wszystkie swoje dane w każdej chwili w sekcji „Profil”.",
    "futurePricing": "Usługa jest obecnie bezpłatna, ale w przyszłości może stać się płatna — poinformujemy o tym z wyprzedzeniem.",
    "gdpr": "Przestrzegamy wymogów RODO/GDPR dotyczących ochrony danych osobowych.",
    "contact": "Pytania dotyczące danych: contact@example.com",
    "termsIntro": "Korzystając z tej usługi, zgadzasz się na poniższe warunki.",
    "termsUsage": "Usługa jest świadczona „tak jak jest” do osobistego śledzenia wydajności i szacunkowego obliczania wynagrodzenia. Wyliczenia są szacunkowe i nie są prawnie wiążące.",
    "termsAccounts": "Odpowiadasz za zachowanie dostępu do swojego konta oraz poprawność wprowadzanych danych.",
    "termsLiability": "Nie odpowiadamy za różnice między wyliczeniami usługi a faktycznym wynagrodzeniem.",
    "lastUpdated": "Ostatnia aktualizacja: czerwiec 2026"
  }
}
```

- [ ] **Step 7: Create en.json (English translation, identical key shape)**

Create `client/messages/en.json`:

```json
{
  "common": {
    "appName": "Wydajnik",
    "loading": "Loading...",
    "save": "Save",
    "cancel": "Cancel",
    "continue": "Continue",
    "back": "Back",
    "finish": "Finish",
    "delete": "Delete",
    "edit": "Edit",
    "add": "Add",
    "yes": "Yes",
    "no": "No",
    "error": "Something went wrong. Please try again.",
    "required": "Required field",
    "optional": "optional",
    "currencySuffix": "PLN",
    "points": "points",
    "packages": "packages",
    "hours": "h",
    "level": "Level"
  },
  "nav": {
    "dashboard": "Dashboard",
    "log": "Entries",
    "profile": "Profile",
    "logout": "Log out",
    "login": "Log in"
  },
  "landing": {
    "title": "Warehouse Productivity Calculator",
    "subtitle": "Track your points, hours and bonuses — get an accurate pay estimate.",
    "loginTab": "Login",
    "registerTab": "Register",
    "email": "Email",
    "password": "Password",
    "displayName": "Name (optional)",
    "loginButton": "Log in",
    "registerButton": "Register",
    "orContinueWith": "or continue with",
    "googleButton": "Sign in with Google",
    "facebookButton": "Sign in with Facebook",
    "loginError": "Could not log in. Check your email and password.",
    "registerError": "Could not register. This email may already be in use."
  },
  "auth": {
    "callbackProcessing": "Signing you in...",
    "callbackError": "Could not complete sign-in. Please try again."
  },
  "onboarding": {
    "title": "Account setup",
    "step": "Step",
    "stepOf": "Step {current} of {total}",
    "measureTitle": "How is your productivity measured?",
    "measureDescription": "Choose what your daily output is counted in.",
    "measurePoints": "Points",
    "measurePackages": "Packages",
    "paymentTitle": "How is your pay calculated?",
    "paymentDescription": "Choose the basis for the rate calculation.",
    "paymentPerHour": "Per hour",
    "paymentPerPackage": "Per package",
    "nightBonusTitle": "Night bonus",
    "nightBonusDescription": "Do you receive extra pay for night hours?",
    "nightBonusEnabled": "Apply night bonus",
    "nightBonusRate": "Rate per night hour (PLN)",
    "housingBonusTitle": "Housing bonus",
    "housingBonusDescription": "Do you receive an allowance for housing?",
    "housingBonusEnabled": "Apply housing bonus",
    "housingBonusAmount": "Housing bonus amount per day (PLN)",
    "thresholdsTitle": "Productivity threshold table",
    "thresholdsDescription": "Add up to 12 thresholds: level, productivity range, and rate.",
    "thresholdLevel": "Level",
    "thresholdMin": "Min",
    "thresholdMax": "Max",
    "thresholdRate": "Rate (PLN)",
    "addThreshold": "Add level",
    "removeThreshold": "Remove",
    "maxThresholdsReached": "Maximum of 12 levels reached",
    "finishButton": "Finish setup"
  },
  "dashboard": {
    "title": "Dashboard",
    "monthSwitcher": "Month",
    "tableDate": "Date",
    "tablePoints": "Points",
    "tableThreshold": "Threshold",
    "tableNightHours": "Night hrs",
    "tableEarnings": "Earnings",
    "total": "TOTAL",
    "noEntries": "No entries for this month.",
    "currentThreshold": "Current threshold",
    "currentThresholdLevel": "Current threshold: {value} — Level {level}",
    "avgDailyHours": "Average daily hours",
    "pointsBuffer": "Points buffer",
    "pointsBufferPerHour": "Points buffer per hour",
    "pointsToNext": "Points to next threshold",
    "estimatedUnitsToNext": "Estimated units to next threshold",
    "last7DaysNote": "Buffer widgets are shown during the last 7 days of the month",
    "chartTitle": "Daily earnings and hours",
    "chartEarnings": "Earnings (PLN)",
    "chartHours": "Hours",
    "editEntry": "Edit",
    "noThreshold": "—"
  },
  "log": {
    "title": "Daily entry",
    "date": "Date",
    "totalValue": "Points/packages for the day",
    "totalValuePoints": "Number of points",
    "totalValuePackages": "Number of packages",
    "hoursWorked": "Hours worked",
    "nightHours": "Night hours",
    "housingApplies": "Apply housing bonus for this day",
    "saveButton": "Save entry",
    "saveSuccess": "Entry saved",
    "saveError": "Could not save the entry",
    "deleteButton": "Delete entry",
    "deleteConfirm": "Delete this entry? This action cannot be undone."
  },
  "profile": {
    "title": "Profile",
    "accountSection": "Account",
    "email": "Email",
    "displayName": "Name",
    "provider": "Sign-in method",
    "settingsSection": "Calculation settings",
    "measureLabel": "Productivity measure",
    "paymentLabel": "Payment type",
    "nightBonusLabel": "Night bonus",
    "nightBonusRateLabel": "Rate per night hour (PLN)",
    "housingBonusLabel": "Housing bonus",
    "housingBonusAmountLabel": "Housing bonus amount (PLN)",
    "thresholdsSection": "Productivity thresholds",
    "languageSection": "Interface language",
    "saveButton": "Save changes",
    "saveSuccess": "Settings saved",
    "saveError": "Could not save settings",
    "dangerZone": "Danger zone",
    "deleteAccountButton": "Delete account and all data",
    "deleteConfirmTitle": "Delete account?",
    "deleteConfirmDescription": "All your data (entries, settings, thresholds) will be permanently deleted. This action cannot be undone.",
    "deleteConfirmButton": "Yes, delete permanently"
  },
  "legal": {
    "privacyTitle": "Privacy Policy",
    "termsTitle": "Terms of Use",
    "privacyIntro": "This policy describes what data we collect and how we use it.",
    "dataCollected": "What data we collect",
    "dataCollectedList": "Email address (for sign-in and contact); your work entries (points/packages, hours, night hours, housing bonus); calculation settings (thresholds, rates, language).",
    "noSelling": "We never sell or share your data with third parties.",
    "deleteAnytime": "You can delete all your data at any time from the Profile page.",
    "futurePricing": "The service is currently free, but may become paid in the future — we will notify you in advance.",
    "gdpr": "We comply with GDPR/RODO requirements for personal data protection.",
    "contact": "Questions about your data: contact@example.com",
    "termsIntro": "By using this service, you agree to the terms below.",
    "termsUsage": "The service is provided \"as is\" for personal productivity tracking and estimated pay calculation. Calculations are estimates and are not legally binding.",
    "termsAccounts": "You are responsible for keeping access to your account secure and for the accuracy of the data you enter.",
    "termsLiability": "We are not liable for discrepancies between the service's calculations and your actual pay.",
    "lastUpdated": "Last updated: June 2026"
  }
}
```

- [ ] **Step 8: Create ro.json (Romanian translation, identical key shape)**

Create `client/messages/ro.json`:

```json
{
  "common": {
    "appName": "Wydajnik",
    "loading": "Se încarcă...",
    "save": "Salvează",
    "cancel": "Anulează",
    "continue": "Continuă",
    "back": "Înapoi",
    "finish": "Finalizează",
    "delete": "Șterge",
    "edit": "Editează",
    "add": "Adaugă",
    "yes": "Da",
    "no": "Nu",
    "error": "A apărut o eroare. Încearcă din nou.",
    "required": "Câmp obligatoriu",
    "optional": "opțional",
    "currencySuffix": "PLN",
    "points": "puncte",
    "packages": "colete",
    "hours": "ore",
    "level": "Nivel"
  },
  "nav": {
    "dashboard": "Tablou de bord",
    "log": "Înregistrări",
    "profile": "Profil",
    "logout": "Deconectare",
    "login": "Conectare"
  },
  "landing": {
    "title": "Calculator de productivitate pentru depozit",
    "subtitle": "Înregistrează puncte, ore și bonusuri — obține o estimare exactă a salariului.",
    "loginTab": "Conectare",
    "registerTab": "Înregistrare",
    "email": "E-mail",
    "password": "Parolă",
    "displayName": "Nume (opțional)",
    "loginButton": "Conectează-te",
    "registerButton": "Înregistrează-te",
    "orContinueWith": "sau continuă cu",
    "googleButton": "Conectare cu Google",
    "facebookButton": "Conectare cu Facebook",
    "loginError": "Conectare nereușită. Verifică e-mailul și parola.",
    "registerError": "Înregistrare nereușită. Acest e-mail poate fi deja folosit."
  },
  "auth": {
    "callbackProcessing": "Se efectuează conectarea...",
    "callbackError": "Conectarea nu a putut fi finalizată. Încearcă din nou."
  },
  "onboarding": {
    "title": "Configurarea contului",
    "step": "Pas",
    "stepOf": "Pasul {current} din {total}",
    "measureTitle": "Cum este măsurată productivitatea?",
    "measureDescription": "Alege în ce se măsoară producția ta zilnică.",
    "measurePoints": "Puncte",
    "measurePackages": "Colete",
    "paymentTitle": "Cum este calculată plata?",
    "paymentDescription": "Alege baza pentru calculul tarifului.",
    "paymentPerHour": "Pe oră",
    "paymentPerPackage": "Pe colet",
    "nightBonusTitle": "Bonus de noapte",
    "nightBonusDescription": "Primești plată suplimentară pentru orele de noapte?",
    "nightBonusEnabled": "Aplică bonus de noapte",
    "nightBonusRate": "Tarif pe oră de noapte (PLN)",
    "housingBonusTitle": "Bonus de cazare",
    "housingBonusDescription": "Primești o alocație pentru cazare?",
    "housingBonusEnabled": "Aplică bonus de cazare",
    "housingBonusAmount": "Suma bonusului de cazare pe zi (PLN)",
    "thresholdsTitle": "Tabel de praguri de productivitate",
    "thresholdsDescription": "Adaugă până la 12 praguri: nivel, interval de productivitate și tarif.",
    "thresholdLevel": "Nivel",
    "thresholdMin": "Min.",
    "thresholdMax": "Max.",
    "thresholdRate": "Tarif (PLN)",
    "addThreshold": "Adaugă nivel",
    "removeThreshold": "Șterge",
    "maxThresholdsReached": "S-a atins maximul de 12 niveluri",
    "finishButton": "Finalizează configurarea"
  },
  "dashboard": {
    "title": "Tablou de bord",
    "monthSwitcher": "Lună",
    "tableDate": "Data",
    "tablePoints": "Puncte",
    "tableThreshold": "Prag",
    "tableNightHours": "Ore noapte",
    "tableEarnings": "Venit",
    "total": "TOTAL",
    "noEntries": "Nu există înregistrări pentru această lună.",
    "currentThreshold": "Prag curent",
    "currentThresholdLevel": "Prag curent: {value} — Nivel {level}",
    "avgDailyHours": "Medie ore pe zi",
    "pointsBuffer": "Rezervă de puncte",
    "pointsBufferPerHour": "Rezervă de puncte pe oră",
    "pointsToNext": "Puncte până la următorul prag",
    "estimatedUnitsToNext": "Unități estimate până la următorul prag",
    "last7DaysNote": "Widget-urile de rezervă sunt afișate în ultimele 7 zile ale lunii",
    "chartTitle": "Venit și ore pe zile",
    "chartEarnings": "Venit (PLN)",
    "chartHours": "Ore",
    "editEntry": "Editează",
    "noThreshold": "—"
  },
  "log": {
    "title": "Înregistrare zilnică",
    "date": "Data",
    "totalValue": "Puncte/colete pe zi",
    "totalValuePoints": "Număr de puncte",
    "totalValuePackages": "Număr de colete",
    "hoursWorked": "Ore lucrate",
    "nightHours": "Ore de noapte",
    "housingApplies": "Aplică bonusul de cazare pentru această zi",
    "saveButton": "Salvează înregistrarea",
    "saveSuccess": "Înregistrare salvată",
    "saveError": "Înregistrarea nu a putut fi salvată",
    "deleteButton": "Șterge înregistrarea",
    "deleteConfirm": "Ștergi această înregistrare? Această acțiune nu poate fi anulată."
  },
  "profile": {
    "title": "Profil",
    "accountSection": "Cont",
    "email": "E-mail",
    "displayName": "Nume",
    "provider": "Metodă de conectare",
    "settingsSection": "Setări de calcul",
    "measureLabel": "Măsura productivității",
    "paymentLabel": "Tip de plată",
    "nightBonusLabel": "Bonus de noapte",
    "nightBonusRateLabel": "Tarif pe oră de noapte (PLN)",
    "housingBonusLabel": "Bonus de cazare",
    "housingBonusAmountLabel": "Suma bonusului de cazare (PLN)",
    "thresholdsSection": "Praguri de productivitate",
    "languageSection": "Limba interfeței",
    "saveButton": "Salvează modificările",
    "saveSuccess": "Setări salvate",
    "saveError": "Setările nu au putut fi salvate",
    "dangerZone": "Zonă periculoasă",
    "deleteAccountButton": "Șterge contul și toate datele",
    "deleteConfirmTitle": "Ștergi contul?",
    "deleteConfirmDescription": "Toate datele tale (înregistrări, setări, praguri) vor fi șterse definitiv. Această acțiune nu poate fi anulată.",
    "deleteConfirmButton": "Da, șterge definitiv"
  },
  "legal": {
    "privacyTitle": "Politica de confidențialitate",
    "termsTitle": "Termeni de utilizare",
    "privacyIntro": "Această politică descrie ce date colectăm și cum le folosim.",
    "dataCollected": "Ce date colectăm",
    "dataCollectedList": "Adresa de e-mail (pentru conectare și contact); înregistrările tale de lucru (puncte/colete, ore, ore de noapte, bonus de cazare); setările de calcul (praguri, tarife, limbă).",
    "noSelling": "Nu vindem și nu partajăm niciodată datele tale cu terți.",
    "deleteAnytime": "Poți șterge toate datele tale în orice moment din pagina Profil.",
    "futurePricing": "Serviciul este momentan gratuit, dar poate deveni cu plată în viitor — te vom anunța din timp.",
    "gdpr": "Respectăm cerințele GDPR/RODO privind protecția datelor cu caracter personal.",
    "contact": "Întrebări despre datele tale: contact@example.com",
    "termsIntro": "Folosind acest serviciu, ești de acord cu termenii de mai jos.",
    "termsUsage": "Serviciul este oferit \"ca atare\" pentru urmărirea personală a productivității și estimarea salariului. Calculele sunt estimative și nu sunt obligatorii din punct de vedere juridic.",
    "termsAccounts": "Ești responsabil pentru păstrarea accesului la contul tău și pentru acuratețea datelor introduse.",
    "termsLiability": "Nu suntem responsabili pentru diferențele dintre calculele serviciului și salariul tău real.",
    "lastUpdated": "Ultima actualizare: iunie 2026"
  }
}
```

- [ ] **Step 9: Commit**

```bash
git add client/i18n/ client/middleware.ts client/messages/
git commit -m "feat(i18n): next-intl routing, middleware, and uk/pl/en/ro messages"
```

---

## Task 2: Root layout, Manrope font, ThemeProvider, locale layout

**Files:**
- Create: `client/app/layout.tsx`
- Create: `client/components/theme-provider.tsx`
- Create: `client/app/[locale]/layout.tsx`

- [ ] **Step 1: Create the root layout with Manrope font**

Create `client/app/layout.tsx`:

```tsx
import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Wydajnik',
  description: 'Warehouse productivity & salary calculator',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk" className={manrope.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
```

Note: the `<html lang>` attribute is overridden per-locale by `app/[locale]/layout.tsx` below. `suppressHydrationWarning` is required because `next-themes` mutates the `class` attribute on `<html>` on the client.

- [ ] **Step 2: Create the ThemeProvider wrapper**

Create `client/components/theme-provider.tsx`:

```tsx
'use client';

import * as React from 'react';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

- [ ] **Step 3: Create the locale layout**

Create `client/app/[locale]/layout.tsx`:

```tsx
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/lib/auth/auth-context';
import { Header } from '@/components/header';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider messages={messages}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <AuthProvider>
              <Header />
              <main className="container py-6">{children}</main>
            </AuthProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
```

Note: this layout renders its own `<html>`/`<body>` so the locale attribute and providers wrap every page. The outer `app/layout.tsx` only supplies the Manrope font class via its own `<html>`/`<body>`; Next.js merges nested layouts' `<html>`/`<body>` tags by using the innermost one's attributes while keeping the font class from the root — in practice this works because `app/layout.tsx` is the actual rendered shell and `[locale]/layout.tsx`'s `<html>`/`<body>` tags are de-duplicated by Next's root-layout requirement. To avoid ambiguity, **remove** the `<html>`/`<body>` wrapper from `app/[locale]/layout.tsx` and instead return a fragment — see Step 4.

- [ ] **Step 4: Fix the locale layout to not duplicate html/body**

Replace the `return (...)` block in `client/app/[locale]/layout.tsx` with:

```tsx
  return (
    <NextIntlClientProvider messages={messages}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <AuthProvider>
          <Header />
          <main className="container py-6">{children}</main>
        </AuthProvider>
      </ThemeProvider>
    </NextIntlClientProvider>
  );
```

The full corrected file `client/app/[locale]/layout.tsx`:

```tsx
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { ThemeProvider } from '@/components/theme-provider';
import { AuthProvider } from '@/lib/auth/auth-context';
import { Header } from '@/components/header';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <NextIntlClientProvider messages={messages}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <AuthProvider>
          <Header />
          <main className="container py-6">{children}</main>
        </AuthProvider>
      </ThemeProvider>
    </NextIntlClientProvider>
  );
}
```

Also update `client/app/layout.tsx` so the `<html lang>` is just a static default (it is only used as a fallback shell; the `lang` attribute is not critical here since `[locale]/layout.tsx` no longer overrides it — set it once via a small client-side effect is unnecessary for this app's scope, leave `lang="uk"` as the document default):

```tsx
import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin', 'latin-ext', 'cyrillic'],
  variable: '--font-manrope',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Wydajnik',
  description: 'Warehouse productivity & salary calculator',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uk" className={manrope.variable} suppressHydrationWarning>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
```

(`AuthProvider` and `Header` are created in Tasks 4 and 13 respectively; this layout will not compile until then — that's expected, build verification happens at the end of Task 13.)

- [ ] **Step 5: Commit**

```bash
git add client/app/layout.tsx client/components/theme-provider.tsx client/app/[locale]/layout.tsx
git commit -m "feat(client): root layout with Manrope font, theme provider, locale layout"
```

---

## Task 3: shadcn/ui setup and base components

**Files:**
- Create: `client/components.json`, `client/lib/utils.ts`
- Create (via CLI): `client/components/ui/button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`, `tabs.tsx`, `select.tsx`, `switch.tsx`, `checkbox.tsx`, `dialog.tsx`, `table.tsx`, `chart.tsx`, `sonner.tsx`, `badge.tsx`, `skeleton.tsx`

- [ ] **Step 1: Create components.json**

Create `client/components.json`:

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "default",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "app/globals.css",
    "baseColor": "slate",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}
```

- [ ] **Step 2: Create lib/utils.ts (cn helper used by all shadcn components)**

Create `client/lib/utils.ts`:

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

- [ ] **Step 3: Generate base UI components via shadcn CLI**

Run (from `client/`):

```bash
npx shadcn@latest add button card input label tabs select switch checkbox dialog table chart sonner badge skeleton -y
```

Expected: creates files under `client/components/ui/` (`button.tsx`, `card.tsx`, `input.tsx`, `label.tsx`, `tabs.tsx`, `select.tsx`, `switch.tsx`, `checkbox.tsx`, `dialog.tsx`, `table.tsx`, `chart.tsx`, `sonner.tsx`, `badge.tsx`, `skeleton.tsx`) and updates `tailwind.config.ts`/`globals.css` if needed (no manual edits required afterward — the CLI writes the same CSS variable names already present from Task 0).

- [ ] **Step 4: Wire up the Sonner toaster in the locale layout**

In `client/app/[locale]/layout.tsx`, add the import and render `<Toaster />` inside `AuthProvider`, after `<Header />`:

```tsx
import { Toaster } from '@/components/ui/sonner';
```

```tsx
        <AuthProvider>
          <Header />
          <main className="container py-6">{children}</main>
          <Toaster />
        </AuthProvider>
```

- [ ] **Step 5: Verify the dev server boots (smoke check)**

Run: `cd client && npm run dev`
Expected: server starts on `http://localhost:3000` without throwing module-not-found errors for `components/ui/*`. (The app will still 404/error on real routes until later tasks add pages — that's expected. Stop the dev server with Ctrl+C after confirming it starts.)

- [ ] **Step 6: Commit**

```bash
git add client/components.json client/lib/utils.ts client/components/ui/ client/app/[locale]/layout.tsx client/tailwind.config.ts client/app/globals.css
git commit -m "chore(client): add shadcn/ui base components"
```

---

## Task 4: Shared types, token storage, axios client + refresh interceptor, AuthContext

**Files:**
- Create: `client/lib/types.ts`
- Create: `client/lib/auth/token-store.ts`
- Create: `client/lib/api/client.ts`
- Create: `client/lib/api/auth.ts`
- Create: `client/lib/api/users.ts`
- Create: `client/lib/api/settings.ts`
- Create: `client/lib/api/entries.ts`
- Create: `client/lib/auth/auth-context.tsx`

**Token storage approach (documented):** the **access token** is kept only in memory (a module-level variable in `token-store.ts`), never written to `localStorage`/cookies — this limits its exposure window if an XSS payload reads storage, since it's lost on full page reload. The **refresh token** is stored in `localStorage` so a reload doesn't force a full re-login; on app bootstrap, the stored refresh token is exchanged for a fresh access token via `POST /auth/refresh`. **Tradeoff:** `localStorage` is readable by any script on the page (XSS risk for the refresh token), but this avoids the complexity of httpOnly cookies + CSRF tokens for a small app with same-site API calls. If this app later handles more sensitive data, migrate the refresh token to an httpOnly cookie set by the server.

- [ ] **Step 1: Create shared API types**

Create `client/lib/types.ts`:

```ts
export type ProductivityMeasure = 'points' | 'packages';
export type PaymentType = 'per_hour' | 'per_package';
export type AuthProvider = 'local' | 'google' | 'facebook';

export interface ThresholdDef {
  level: number;
  minValue: number;
  maxValue: number;
  rate: number;
}

export interface UserSettings {
  productivityMeasure: ProductivityMeasure;
  paymentType: PaymentType;
  currency: string;
  nightBonusEnabled: boolean;
  nightBonusRate: number;
  housingBonusEnabled: boolean;
  housingBonusAmount: number;
  language: string;
  thresholds: ThresholdDef[];
}

export interface UpdateSettingsDto extends Partial<UserSettings> {}

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  provider: AuthProvider;
  onboardingCompleted: boolean;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface DailyResult {
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  total: number;
}

export interface MonthlySummary {
  totalValue: number;
  totalHours: number;
  totalNightHours: number;
  productivity: number | null;
  threshold: ThresholdDef | null;
  basePay: number;
  nightBonus: number;
  housingBonus: number;
  total: number;
}

export interface WidgetData {
  currentThreshold: ThresholdDef | null;
  avgDailyHours: number | null;
  pointsBuffer: number | null;
  pointsBufferPerHour: number | null;
  pointsToNext: number | null;
  estimatedUnitsToNext: number | null;
}

export interface DailyEntryRow {
  id: string;
  date: string;
  totalValue: number;
  hoursWorked: number;
  nightHours: number;
  housingApplies: boolean;
  result: DailyResult;
}

export interface MonthResponse {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
  widgets: WidgetData;
}

export interface UpsertEntryDto {
  date: string;
  totalValue: number;
  hoursWorked: number;
  nightHours?: number;
  housingApplies?: boolean;
}
```

- [ ] **Step 2: Create the token store**

Create `client/lib/auth/token-store.ts`:

```ts
const REFRESH_TOKEN_KEY = 'wydajnik.refreshToken';

// In-memory only; lost on full page reload by design (see plan Task 4 notes).
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setRefreshToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  }
}

export function setTokens(tokens: { accessToken: string; refreshToken: string }): void {
  setAccessToken(tokens.accessToken);
  setRefreshToken(tokens.refreshToken);
}

export function clearTokens(): void {
  setAccessToken(null);
  setRefreshToken(null);
}
```

- [ ] **Step 3: Create the axios instance with request/response interceptors**

Create `client/lib/api/client.ts`:

```ts
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens,
} from '@/lib/auth/token-store';

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const apiClient = axios.create({
  baseURL: API_URL,
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await axios.post<{
      accessToken: string;
      refreshToken: string;
    }>(
      `${API_URL}/auth/refresh`,
      {},
      { headers: { Authorization: `Bearer ${refreshToken}` } },
    );
    setTokens(response.data);
    return response.data.accessToken;
  } catch {
    clearTokens();
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login') &&
      !original.url?.includes('/auth/register')
    ) {
      original._retry = true;

      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newToken = await refreshPromise;
      if (newToken) {
        original.headers = original.headers ?? {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(original);
      }
    }

    return Promise.reject(error);
  },
);
```

- [ ] **Step 4: Create the auth API wrapper**

Create `client/lib/api/auth.ts`:

```ts
import { apiClient } from './client';
import type { TokenPair } from '@/lib/types';

export interface RegisterPayload {
  email: string;
  password: string;
  displayName?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function register(payload: RegisterPayload): Promise<TokenPair> {
  const { data } = await apiClient.post<TokenPair>('/auth/register', payload);
  return data;
}

export async function login(payload: LoginPayload): Promise<TokenPair> {
  const { data } = await apiClient.post<TokenPair>('/auth/login', payload);
  return data;
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout');
}
```

- [ ] **Step 5: Create the users API wrapper**

Create `client/lib/api/users.ts`:

```ts
import { apiClient } from './client';
import type { CurrentUser } from '@/lib/types';

export async function getMe(): Promise<CurrentUser> {
  const { data } = await apiClient.get<CurrentUser>('/users/me');
  return data;
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete('/users/me');
}
```

- [ ] **Step 6: Create the settings API wrapper**

Create `client/lib/api/settings.ts`:

```ts
import { apiClient } from './client';
import type { UpdateSettingsDto, UserSettings } from '@/lib/types';

export async function getSettings(): Promise<UserSettings> {
  const { data } = await apiClient.get<UserSettings>('/settings');
  return data;
}

export async function updateSettings(
  dto: UpdateSettingsDto,
): Promise<UserSettings> {
  const { data } = await apiClient.put<UserSettings>('/settings', dto);
  return data;
}

export async function completeOnboarding(): Promise<{
  onboardingCompleted: true;
}> {
  const { data } = await apiClient.post<{ onboardingCompleted: true }>(
    '/settings/complete-onboarding',
  );
  return data;
}
```

- [ ] **Step 7: Create the entries API wrapper**

Create `client/lib/api/entries.ts`:

```ts
import { apiClient } from './client';
import type { MonthResponse, UpsertEntryDto } from '@/lib/types';

export async function getMonth(month: string): Promise<MonthResponse> {
  const { data } = await apiClient.get<MonthResponse>('/entries', {
    params: { month },
  });
  return data;
}

export async function upsertEntry(dto: UpsertEntryDto) {
  const { data } = await apiClient.post('/entries', dto);
  return data;
}

export async function deleteEntry(id: string): Promise<void> {
  await apiClient.delete(`/entries/${id}`);
}
```

- [ ] **Step 8: Create the AuthContext**

Create `client/lib/auth/auth-context.tsx`:

```tsx
'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  clearTokens,
  getRefreshToken,
  setAccessToken,
  setTokens,
} from './token-store';
import { getMe } from '@/lib/api/users';
import { apiClient, API_URL } from '@/lib/api/client';
import type { CurrentUser, TokenPair } from '@/lib/types';
import axios from 'axios';

interface AuthContextValue {
  user: CurrentUser | null;
  loading: boolean;
  setTokensAndLoadUser: (tokens: TokenPair) => Promise<CurrentUser>;
  refreshUser: () => Promise<CurrentUser | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<CurrentUser | null> => {
    try {
      const me = await getMe();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  const setTokensAndLoadUser = useCallback(
    async (tokens: TokenPair): Promise<CurrentUser> => {
      setTokens(tokens);
      const me = await getMe();
      setUser(me);
      return me;
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // ignore network errors on logout
    }
    clearTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await axios.post<TokenPair>(
          `${API_URL}/auth/refresh`,
          {},
          { headers: { Authorization: `Bearer ${refreshToken}` } },
        );
        if (cancelled) return;
        setTokens(response.data);
        const me = await getMe();
        if (!cancelled) setUser(me);
      } catch {
        if (!cancelled) {
          setAccessToken(null);
          clearTokens();
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, setTokensAndLoadUser, refreshUser, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
```

- [ ] **Step 9: Commit**

```bash
git add client/lib/types.ts client/lib/auth/ client/lib/api/
git commit -m "feat(client): axios client with refresh interceptor, token store, AuthContext"
```

---

## Task 5: Format and month helpers (TDD with Vitest)

**Files:**
- Create: `client/lib/format.ts`, `client/lib/format.test.ts`
- Create: `client/lib/month.ts`, `client/lib/month.test.ts`

- [ ] **Step 1: Write failing tests for format.ts**

Create `client/lib/format.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { formatCurrency, formatNumber, formatHours } from './format';

describe('formatCurrency', () => {
  it('formats a positive number with two decimals and PLN suffix', () => {
    expect(formatCurrency(1234.5)).toBe('1234.50 PLN');
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe('0.00 PLN');
  });

  it('rounds to two decimals', () => {
    expect(formatCurrency(99.999)).toBe('100.00 PLN');
  });

  it('formats negative numbers', () => {
    expect(formatCurrency(-5.5)).toBe('-5.50 PLN');
  });
});

describe('formatNumber', () => {
  it('formats with up to two decimals, trimming trailing zeros', () => {
    expect(formatNumber(155.5)).toBe('155.5');
    expect(formatNumber(155)).toBe('155');
    expect(formatNumber(155.55)).toBe('155.55');
  });

  it('returns a dash for null', () => {
    expect(formatNumber(null)).toBe('—');
  });
});

describe('formatHours', () => {
  it('formats hours with one decimal', () => {
    expect(formatHours(8)).toBe('8.0');
    expect(formatHours(7.25)).toBe('7.3');
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd client && npx vitest run lib/format.test.ts`
Expected: FAIL with "Cannot find module './format'".

- [ ] **Step 3: Implement format.ts**

Create `client/lib/format.ts`:

```ts
export function formatCurrency(value: number): string {
  return `${value.toFixed(2)} PLN`;
}

export function formatNumber(value: number | null): string {
  if (value === null) return '—';
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return rounded.toString();
  // Trim trailing zero from two-decimal values like 155.50 -> 155.5
  return rounded.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
}

export function formatHours(value: number): string {
  return value.toFixed(1);
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd client && npx vitest run lib/format.test.ts`
Expected: PASS (all `formatCurrency`/`formatNumber`/`formatHours` cases green).

- [ ] **Step 5: Write failing tests for month.ts**

Create `client/lib/month.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import {
  daysInMonth,
  isInLastSevenDaysOfMonth,
  currentMonthString,
  shiftMonth,
} from './month';

describe('daysInMonth', () => {
  it('returns 30 for June 2026', () => {
    expect(daysInMonth('2026-06')).toBe(30);
  });

  it('returns 28 for February 2026 (non-leap)', () => {
    expect(daysInMonth('2026-02')).toBe(28);
  });

  it('returns 29 for February 2028 (leap)', () => {
    expect(daysInMonth('2028-02')).toBe(29);
  });
});

describe('isInLastSevenDaysOfMonth', () => {
  it('is true for the last day of a 30-day month', () => {
    expect(isInLastSevenDaysOfMonth('2026-06-30')).toBe(true);
  });

  it('is true exactly 7 days from the end (day 24 of a 30-day month)', () => {
    expect(isInLastSevenDaysOfMonth('2026-06-24')).toBe(true);
  });

  it('is false 8 days from the end (day 23 of a 30-day month)', () => {
    expect(isInLastSevenDaysOfMonth('2026-06-23')).toBe(false);
  });

  it('handles 31-day months', () => {
    expect(isInLastSevenDaysOfMonth('2026-07-25')).toBe(true);
    expect(isInLastSevenDaysOfMonth('2026-07-24')).toBe(false);
  });

  it('handles February (28 days)', () => {
    expect(isInLastSevenDaysOfMonth('2026-02-22')).toBe(true);
    expect(isInLastSevenDaysOfMonth('2026-02-21')).toBe(false);
  });
});

describe('currentMonthString', () => {
  it('formats a Date as YYYY-MM', () => {
    expect(currentMonthString(new Date(2026, 5, 15))).toBe('2026-06');
    expect(currentMonthString(new Date(2026, 0, 1))).toBe('2026-01');
  });
});

describe('shiftMonth', () => {
  it('moves forward across a year boundary', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
  });

  it('moves backward across a year boundary', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });

  it('moves within the same year', () => {
    expect(shiftMonth('2026-06', 1)).toBe('2026-07');
    expect(shiftMonth('2026-06', -1)).toBe('2026-05');
  });
});
```

- [ ] **Step 6: Run the tests to verify they fail**

Run: `cd client && npx vitest run lib/month.test.ts`
Expected: FAIL with "Cannot find module './month'".

- [ ] **Step 7: Implement month.ts**

Create `client/lib/month.ts`:

```ts
/** Number of days in a "YYYY-MM" month string. */
export function daysInMonth(month: string): number {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  // Day 0 of next month = last day of this month.
  return new Date(year, mon, 0).getDate();
}

/**
 * Returns true if the given "YYYY-MM-DD" date falls within the last 7 days
 * of its month (inclusive), i.e. dashboard buffer widgets should be shown.
 */
export function isInLastSevenDaysOfMonth(date: string): boolean {
  const [year, mon, day] = date.split('-').map((n) => parseInt(n, 10));
  const total = daysInMonth(`${year}-${String(mon).padStart(2, '0')}`);
  return day > total - 7;
}

/** Formats a Date as "YYYY-MM" using local time. */
export function currentMonthString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/** Shifts a "YYYY-MM" string by `delta` months (can be negative). */
export function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split('-').map((n) => parseInt(n, 10));
  const date = new Date(year, mon - 1 + delta, 1);
  return currentMonthString(date);
}
```

- [ ] **Step 8: Run the tests to verify they pass**

Run: `cd client && npx vitest run lib/month.test.ts`
Expected: PASS (all `daysInMonth`/`isInLastSevenDaysOfMonth`/`currentMonthString`/`shiftMonth` cases green).

- [ ] **Step 9: Commit**

```bash
git add client/lib/format.ts client/lib/format.test.ts client/lib/month.ts client/lib/month.test.ts
git commit -m "feat(client): currency/number formatters and month helpers (TDD)"
```

---

## Task 6: Header, ThemeToggle, LanguageSwitcher

**Files:**
- Create: `client/components/theme-toggle.tsx`
- Create: `client/components/language-switcher.tsx`
- Create: `client/components/header.tsx`

- [ ] **Step 1: Create the ThemeToggle**

Create `client/components/theme-toggle.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <Button variant="ghost" size="icon" aria-hidden="true" />;
  }

  const isDark = theme === 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle theme"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
```

- [ ] **Step 2: Create the LanguageSwitcher**

Create `client/components/language-switcher.tsx`:

```tsx
'use client';

import { useLocale } from 'next-intl';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

const LOCALE_LABELS: Record<string, string> = {
  uk: 'Українська',
  pl: 'Polski',
  en: 'English',
  ro: 'Română',
};

export function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <Select
      value={locale}
      onValueChange={(next) => {
        router.replace(pathname, { locale: next });
      }}
    >
      <SelectTrigger className="w-[140px]" aria-label="Language">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {routing.locales.map((loc) => (
          <SelectItem key={loc} value={loc}>
            {LOCALE_LABELS[loc]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
```

- [ ] **Step 3: Create the Header**

Create `client/components/header.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';
import { LanguageSwitcher } from '@/components/language-switcher';
import { useAuth } from '@/lib/auth/auth-context';

export function Header() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const { user, signOut } = useAuth();

  return (
    <header className="border-b">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="text-lg font-bold">
          {tCommon('appName')}
        </Link>

        <nav className="flex items-center gap-2">
          {user && (
            <>
              <Button asChild variant="ghost">
                <Link href="/dashboard">{t('dashboard')}</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/log">{t('log')}</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/profile">{t('profile')}</Link>
              </Button>
              <Button variant="ghost" onClick={() => signOut()}>
                {t('logout')}
              </Button>
            </>
          )}
          {!user && (
            <Button asChild variant="ghost">
              <Link href="/">{t('login')}</Link>
            </Button>
          )}
          <LanguageSwitcher />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
```

- [ ] **Step 4: Manual verification**

Run: `cd client && npm run dev`
Expected: visiting `http://localhost:3000` redirects to `http://localhost:3000/uk` (default locale) and the header renders with the app name, language switcher and theme toggle, with no console errors about missing modules. The `/dashboard`, `/log`, `/profile` links are not yet visible because `user` is `null` (not logged in) — that is expected.

- [ ] **Step 5: Commit**

```bash
git add client/components/theme-toggle.tsx client/components/language-switcher.tsx client/components/header.tsx
git commit -m "feat(client): header, theme toggle, language switcher"
```

---

## Task 7: Landing page (login/register + OAuth buttons)

**Files:**
- Create: `client/components/oauth-buttons.tsx`
- Create: `client/app/[locale]/page.tsx`

- [ ] **Step 1: Create the OAuthButtons component**

Create `client/components/oauth-buttons.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { API_URL } from '@/lib/api/client';

export function OAuthButtons() {
  const t = useTranslations('landing');

  return (
    <div className="space-y-2">
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">
            {t('orContinueWith')}
          </span>
        </div>
      </div>

      <Button asChild variant="outline" className="w-full">
        <a href={`${API_URL}/auth/google`}>{t('googleButton')}</a>
      </Button>
      <Button asChild variant="outline" className="w-full">
        <a href={`${API_URL}/auth/facebook`}>{t('facebookButton')}</a>
      </Button>
    </div>
  );
}
```

- [ ] **Step 2: Create the landing page with login/register tabs**

Create `client/app/[locale]/page.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { OAuthButtons } from '@/components/oauth-buttons';
import { useAuth } from '@/lib/auth/auth-context';
import { login, register } from '@/lib/api/auth';
import { useRouter } from '@/i18n/navigation';

export default function LandingPage() {
  const t = useTranslations('landing');
  const { user, loading, setTokensAndLoadUser } = useAuth();
  const router = useRouter();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(user.onboardingCompleted ? '/dashboard' : '/onboarding');
    }
  }, [loading, user, router]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const tokens = await login({ email, password });
      const me = await setTokensAndLoadUser(tokens);
      router.replace(me.onboardingCompleted ? '/dashboard' : '/onboarding');
    } catch {
      setError(t('loginError'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const tokens = await register({
        email,
        password,
        displayName: displayName || undefined,
      });
      const me = await setTokensAndLoadUser(tokens);
      router.replace(me.onboardingCompleted ? '/dashboard' : '/onboarding');
    } catch {
      setError(t('registerError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="mx-auto flex max-w-md flex-col gap-6 py-8"
    >
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
        <p className="mt-2 text-muted-foreground">{t('subtitle')}</p>
      </div>

      <Card>
        <CardHeader>
          <Tabs value={tab} onValueChange={(v) => setTab(v as 'login' | 'register')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">{t('loginTab')}</TabsTrigger>
              <TabsTrigger value="register">{t('registerTab')}</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">{t('email')}</Label>
                  <Input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">{t('password')}</Label>
                  <Input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
                <Button type="submit" className="w-full" disabled={submitting}>
                  {t('loginButton')}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form onSubmit={handleRegister} className="mt-4 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="register-email">{t('email')}</Label>
                  <Input
                    id="register-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-password">{t('password')}</Label>
                  <Input
                    id="register-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-name">{t('displayName')}</Label>
                  <Input
                    id="register-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
                <Button type="submit" className="w-full" disabled={submitting}>
                  {t('registerButton')}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardHeader>
        <CardContent>
          <OAuthButtons />
        </CardContent>
      </Card>
    </motion.div>
  );
}
```

- [ ] **Step 3: Manual verification**

Run: `cd client && npm run dev`
Expected: `http://localhost:3000/uk` shows the landing page with Login/Register tabs, both forms, and Google/Facebook buttons that link to `http://localhost:4000/auth/google` and `/auth/facebook`. Switching tabs is instant; submitting with the server not running shows the localized error message under the form instead of crashing.

- [ ] **Step 4: Commit**

```bash
git add client/components/oauth-buttons.tsx "client/app/[locale]/page.tsx"
git commit -m "feat(client): landing page with login/register tabs and OAuth buttons"
```

---

## Task 8: OAuth callback page

**Files:**
- Create: `client/app/[locale]/auth/callback/page.tsx`

- [ ] **Step 1: Create the callback page**

This page reads `access`/`refresh` from the query string (set by the server's OAuth redirect), stores them via `setTokensAndLoadUser`, then redirects to `/onboarding` or `/dashboard` based on `onboardingCompleted`.

Create `client/app/[locale]/auth/callback/page.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/auth/auth-context';
import { useRouter } from '@/i18n/navigation';

export default function AuthCallbackPage() {
  const t = useTranslations('auth');
  const searchParams = useSearchParams();
  const { setTokensAndLoadUser } = useAuth();
  const router = useRouter();
  const [error, setError] = useState(false);

  useEffect(() => {
    const access = searchParams.get('access');
    const refresh = searchParams.get('refresh');

    if (!access || !refresh) {
      setError(true);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const me = await setTokensAndLoadUser({
          accessToken: access,
          refreshToken: refresh,
        });
        if (cancelled) return;
        router.replace(me.onboardingCompleted ? '/dashboard' : '/onboarding');
      } catch {
        if (!cancelled) setError(true);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      {error ? (
        <p className="text-destructive">{t('callbackError')}</p>
      ) : (
        <>
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground">{t('callbackProcessing')}</p>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Manual verification**

Run: `cd client && npm run dev`
Expected: visiting `http://localhost:3000/uk/auth/callback?access=fake&refresh=fake` shows the spinner, then either redirects (if `/users/me` succeeds against a running server) or shows the localized error message if the server is unreachable/tokens are invalid — no crash either way.

- [ ] **Step 3: Commit**

```bash
git add "client/app/[locale]/auth/callback/page.tsx"
git commit -m "feat(client): OAuth callback page that stores tokens and redirects"
```

---

## Task 9: Onboarding wizard

**Files:**
- Create: `client/components/onboarding-wizard.tsx`
- Create: `client/app/[locale]/onboarding/page.tsx`

The wizard has 5 steps: (1) productivity measure, (2) payment type, (3) night bonus, (4) housing bonus, (5) threshold table (up to 12 rows). All fields have sensible defaults matching the server's `buildDefaultSettings()` (points / per_hour / night bonus off / housing bonus off / 3 starter thresholds). On finish: `PUT /settings` with the collected values, then `POST /settings/complete-onboarding`, then redirect to `/dashboard`.

- [ ] **Step 1: Create the OnboardingWizard component (steps 1-2)**

Create `client/components/onboarding-wizard.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type {
  PaymentType,
  ProductivityMeasure,
  ThresholdDef,
  UpdateSettingsDto,
} from '@/lib/types';
import { updateSettings, completeOnboarding } from '@/lib/api/settings';
import { useRouter } from '@/i18n/navigation';

const TOTAL_STEPS = 5;

const DEFAULT_THRESHOLDS: ThresholdDef[] = [
  { level: 1, minValue: 0, maxValue: 145.99, rate: 28 },
  { level: 2, minValue: 146, maxValue: 155.99, rate: 30 },
  { level: 3, minValue: 156, maxValue: 999, rate: 33 },
];

export function OnboardingWizard() {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const [productivityMeasure, setProductivityMeasure] =
    useState<ProductivityMeasure>('points');
  const [paymentType, setPaymentType] = useState<PaymentType>('per_hour');
  const [nightBonusEnabled, setNightBonusEnabled] = useState(false);
  const [nightBonusRate, setNightBonusRate] = useState('0');
  const [housingBonusEnabled, setHousingBonusEnabled] = useState(false);
  const [housingBonusAmount, setHousingBonusAmount] = useState('0');
  const [thresholds, setThresholds] = useState<ThresholdDef[]>(
    DEFAULT_THRESHOLDS,
  );

  function next() {
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  }

  function back() {
    setStep((s) => Math.max(1, s - 1));
  }

  function updateThreshold(
    index: number,
    field: keyof ThresholdDef,
    value: number,
  ) {
    setThresholds((prev) =>
      prev.map((th, i) => (i === index ? { ...th, [field]: value } : th)),
    );
  }

  function addThreshold() {
    setThresholds((prev) => {
      if (prev.length >= 12) return prev;
      const nextLevel = prev.length + 1;
      const last = prev[prev.length - 1];
      return [
        ...prev,
        {
          level: nextLevel,
          minValue: last ? last.maxValue + 0.01 : 0,
          maxValue: last ? last.maxValue + 10 : 100,
          rate: last ? last.rate + 1 : 25,
        },
      ];
    });
  }

  function removeThreshold(index: number) {
    setThresholds((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((th, i) => ({ ...th, level: i + 1 })),
    );
  }

  async function finish() {
    setSubmitting(true);
    try {
      const dto: UpdateSettingsDto = {
        productivityMeasure,
        paymentType,
        nightBonusEnabled,
        nightBonusRate: Number(nightBonusRate) || 0,
        housingBonusEnabled,
        housingBonusAmount: Number(housingBonusAmount) || 0,
        thresholds,
      };
      await updateSettings(dto);
      await completeOnboarding();
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="mx-auto flex max-w-2xl flex-col gap-6 py-8"
    >
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('stepOf', { current: step, total: TOTAL_STEPS })}
        </p>
      </div>

      <Card>
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
          >
            {step === 1 && (
              <>
                <CardHeader>
                  <CardTitle>{t('measureTitle')}</CardTitle>
                  <CardDescription>{t('measureDescription')}</CardDescription>
                </CardHeader>
                <CardContent className="flex gap-3">
                  <Button
                    variant={
                      productivityMeasure === 'points' ? 'default' : 'outline'
                    }
                    onClick={() => setProductivityMeasure('points')}
                  >
                    {t('measurePoints')}
                  </Button>
                  <Button
                    variant={
                      productivityMeasure === 'packages'
                        ? 'default'
                        : 'outline'
                    }
                    onClick={() => setProductivityMeasure('packages')}
                  >
                    {t('measurePackages')}
                  </Button>
                </CardContent>
              </>
            )}

            {step === 2 && (
              <>
                <CardHeader>
                  <CardTitle>{t('paymentTitle')}</CardTitle>
                  <CardDescription>{t('paymentDescription')}</CardDescription>
                </CardHeader>
                <CardContent className="flex gap-3">
                  <Button
                    variant={paymentType === 'per_hour' ? 'default' : 'outline'}
                    onClick={() => setPaymentType('per_hour')}
                  >
                    {t('paymentPerHour')}
                  </Button>
                  <Button
                    variant={
                      paymentType === 'per_package' ? 'default' : 'outline'
                    }
                    onClick={() => setPaymentType('per_package')}
                  >
                    {t('paymentPerPackage')}
                  </Button>
                </CardContent>
              </>
            )}

            {step === 3 && (
              <>
                <CardHeader>
                  <CardTitle>{t('nightBonusTitle')}</CardTitle>
                  <CardDescription>
                    {t('nightBonusDescription')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="night-bonus-enabled">
                      {t('nightBonusEnabled')}
                    </Label>
                    <Switch
                      id="night-bonus-enabled"
                      checked={nightBonusEnabled}
                      onCheckedChange={setNightBonusEnabled}
                    />
                  </div>
                  {nightBonusEnabled && (
                    <div className="space-y-2">
                      <Label htmlFor="night-bonus-rate">
                        {t('nightBonusRate')}
                      </Label>
                      <Input
                        id="night-bonus-rate"
                        type="number"
                        step="0.01"
                        min="0"
                        value={nightBonusRate}
                        onChange={(e) => setNightBonusRate(e.target.value)}
                      />
                    </div>
                  )}
                </CardContent>
              </>
            )}

            {step === 4 && (
              <>
                <CardHeader>
                  <CardTitle>{t('housingBonusTitle')}</CardTitle>
                  <CardDescription>
                    {t('housingBonusDescription')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="housing-bonus-enabled">
                      {t('housingBonusEnabled')}
                    </Label>
                    <Switch
                      id="housing-bonus-enabled"
                      checked={housingBonusEnabled}
                      onCheckedChange={setHousingBonusEnabled}
                    />
                  </div>
                  {housingBonusEnabled && (
                    <div className="space-y-2">
                      <Label htmlFor="housing-bonus-amount">
                        {t('housingBonusAmount')}
                      </Label>
                      <Input
                        id="housing-bonus-amount"
                        type="number"
                        step="0.01"
                        min="0"
                        value={housingBonusAmount}
                        onChange={(e) => setHousingBonusAmount(e.target.value)}
                      />
                    </div>
                  )}
                </CardContent>
              </>
            )}

            {step === 5 && (
              <>
                <CardHeader>
                  <CardTitle>{t('thresholdsTitle')}</CardTitle>
                  <CardDescription>
                    {t('thresholdsDescription')}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-2 text-xs font-medium text-muted-foreground">
                    <span>{t('thresholdLevel')}</span>
                    <span>{t('thresholdMin')}</span>
                    <span>{t('thresholdMax')}</span>
                    <span>{t('thresholdRate')}</span>
                    <span />
                  </div>
                  {thresholds.map((th, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[auto_1fr_1fr_1fr_auto] items-center gap-2"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-sm font-medium">
                        {th.level}
                      </span>
                      <Input
                        type="number"
                        step="0.01"
                        value={th.minValue}
                        onChange={(e) =>
                          updateThreshold(
                            index,
                            'minValue',
                            Number(e.target.value),
                          )
                        }
                      />
                      <Input
                        type="number"
                        step="0.01"
                        value={th.maxValue}
                        onChange={(e) =>
                          updateThreshold(
                            index,
                            'maxValue',
                            Number(e.target.value),
                          )
                        }
                      />
                      <Input
                        type="number"
                        step="0.01"
                        value={th.rate}
                        onChange={(e) =>
                          updateThreshold(
                            index,
                            'rate',
                            Number(e.target.value),
                          )
                        }
                      />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeThreshold(index)}
                        disabled={thresholds.length <= 1}
                      >
                        {tCommon('delete')}
                      </Button>
                    </div>
                  ))}
                  {thresholds.length < 12 ? (
                    <Button variant="outline" size="sm" onClick={addThreshold}>
                      {t('addThreshold')}
                    </Button>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {t('maxThresholdsReached')}
                    </p>
                  )}
                </CardContent>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <CardContent className="flex justify-between border-t pt-4">
          <Button variant="outline" onClick={back} disabled={step === 1}>
            {tCommon('back')}
          </Button>
          {step < TOTAL_STEPS ? (
            <Button onClick={next}>{tCommon('continue')}</Button>
          ) : (
            <Button onClick={finish} disabled={submitting}>
              {t('finishButton')}
            </Button>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
```

- [ ] **Step 2: Create the onboarding page**

Create `client/app/[locale]/onboarding/page.tsx`:

```tsx
'use client';

import { useEffect } from 'react';
import { OnboardingWizard } from '@/components/onboarding-wizard';
import { useAuth } from '@/lib/auth/auth-context';
import { useRouter } from '@/i18n/navigation';

export default function OnboardingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/');
      return;
    }
    if (user.onboardingCompleted) {
      router.replace('/dashboard');
    }
  }, [loading, user, router]);

  if (loading || !user || user.onboardingCompleted) {
    return null;
  }

  return <OnboardingWizard />;
}
```

- [ ] **Step 3: Manual verification**

Run: `cd client && npm run dev`
Expected: with a logged-in user whose `onboardingCompleted` is `false` (register a fresh account against a running server), `/uk/onboarding` shows step 1 of 5 with a "Step 1 of 5" caption, Continue/Back buttons work, the threshold table on step 5 starts with 3 rows, "Add level" appends a row (up to 12), and "Finish setup" calls `PUT /settings` + `POST /settings/complete-onboarding` and redirects to `/uk/dashboard`.

- [ ] **Step 4: Commit**

```bash
git add client/components/onboarding-wizard.tsx "client/app/[locale]/onboarding/page.tsx"
git commit -m "feat(client): onboarding wizard (measure, payment, bonuses, thresholds)"
```

---

## Task 10: CountUp helper component

**Files:**
- Create: `client/components/count-up.tsx`

- [ ] **Step 1: Create the CountUp component**

A small Framer Motion-driven count-up for totals (respects `prefers-reduced-motion` by snapping instantly).

Create `client/components/count-up.tsx`:

```tsx
'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

interface CountUpProps {
  value: number;
  formatter: (value: number) => string;
  className?: string;
}

export function CountUp({ value, formatter, className }: CountUpProps) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const previous = useRef(value);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(value);
      previous.current = value;
      return;
    }

    const from = previous.current;
    const controls = animate(from, value, {
      duration: 0.25,
      ease: 'easeOut',
      onUpdate: (latest) => setDisplay(latest),
      onComplete: () => {
        previous.current = value;
      },
    });

    return () => controls.stop();
  }, [value, prefersReducedMotion]);

  return <span className={className}>{formatter(display)}</span>;
}
```

- [ ] **Step 2: Commit**

```bash
git add client/components/count-up.tsx
git commit -m "feat(client): CountUp component respecting prefers-reduced-motion"
```

---

## Task 11: MonthTable and TotalsRow

**Files:**
- Create: `client/components/month-table.tsx`
- Create: `client/components/totals-row.tsx`

- [ ] **Step 1: Create the TotalsRow component**

Create `client/components/totals-row.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { TableCell, TableRow } from '@/components/ui/table';
import { CountUp } from '@/components/count-up';
import { formatCurrency, formatHours, formatNumber } from '@/lib/format';
import type { MonthlySummary } from '@/lib/types';

interface TotalsRowProps {
  monthly: MonthlySummary;
}

export function TotalsRow({ monthly }: TotalsRowProps) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  return (
    <TableRow className="border-t-2 font-semibold">
      <TableCell>{t('total')}</TableCell>
      <TableCell>{formatNumber(monthly.totalValue)}</TableCell>
      <TableCell>
        {monthly.threshold
          ? `${tCommon('level')} ${monthly.threshold.level}`
          : t('noThreshold')}
      </TableCell>
      <TableCell>{formatHours(monthly.totalNightHours)}</TableCell>
      <TableCell>
        <CountUp value={monthly.total} formatter={formatCurrency} />
      </TableCell>
    </TableRow>
  );
}
```

- [ ] **Step 2: Create the MonthTable component**

Create `client/components/month-table.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { TotalsRow } from '@/components/totals-row';
import { formatCurrency, formatHours, formatNumber } from '@/lib/format';
import type { DailyEntryRow, MonthlySummary } from '@/lib/types';
import { Link } from '@/i18n/navigation';

interface MonthTableProps {
  days: DailyEntryRow[];
  monthly: MonthlySummary;
}

export function MonthTable({ days, monthly }: MonthTableProps) {
  const t = useTranslations('dashboard');
  const tCommon = useTranslations('common');

  if (days.length === 0) {
    return <p className="py-8 text-center text-muted-foreground">{t('noEntries')}</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t('tableDate')}</TableHead>
          <TableHead>{t('tablePoints')}</TableHead>
          <TableHead>{t('tableThreshold')}</TableHead>
          <TableHead>{t('tableNightHours')}</TableHead>
          <TableHead>{t('tableEarnings')}</TableHead>
          <TableHead className="sr-only">{t('editEntry')}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {days.map((day, index) => (
          <motion.tr
            key={day.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15, delay: Math.min(index * 0.02, 0.3) }}
            className="border-b transition-colors hover:bg-muted/50"
          >
            <TableCell>{day.date}</TableCell>
            <TableCell>{formatNumber(day.totalValue)}</TableCell>
            <TableCell>
              {day.result.threshold
                ? `${tCommon('level')} ${day.result.threshold.level}`
                : t('noThreshold')}
            </TableCell>
            <TableCell>{formatHours(day.nightHours)}</TableCell>
            <TableCell>{formatCurrency(day.result.total)}</TableCell>
            <TableCell className="text-right">
              <Button asChild variant="ghost" size="sm">
                <Link href={{ pathname: '/log', query: { date: day.date } }}>
                  {t('editEntry')}
                </Link>
              </Button>
            </TableCell>
          </motion.tr>
        ))}
        <TotalsRow monthly={monthly} />
      </TableBody>
    </Table>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add client/components/month-table.tsx client/components/totals-row.tsx
git commit -m "feat(client): MonthTable and TotalsRow with staggered row animation"
```

---

## Task 12: ThresholdWidget and BufferWidget

**Files:**
- Create: `client/components/threshold-widget.tsx`
- Create: `client/components/buffer-widget.tsx`

- [ ] **Step 1: Create the ThresholdWidget**

Create `client/components/threshold-widget.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatHours } from '@/lib/format';
import type { WidgetData } from '@/lib/types';

interface ThresholdWidgetProps {
  widgets: WidgetData;
}

export function ThresholdWidget({ widgets }: ThresholdWidgetProps) {
  const t = useTranslations('dashboard');

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {t('currentThreshold')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {widgets.currentThreshold ? (
          <p className="text-2xl font-bold">
            {t('currentThresholdLevel', {
              value: widgets.currentThreshold.minValue,
              level: widgets.currentThreshold.level,
            })}
          </p>
        ) : (
          <p className="text-2xl font-bold">{t('noThreshold')}</p>
        )}
        {widgets.avgDailyHours !== null && (
          <p className="text-sm text-muted-foreground">
            {t('avgDailyHours')}: {formatHours(widgets.avgDailyHours)}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Create the BufferWidget**

Shown only during the last 7 days of the month (the page decides when to render it, per the `isInLastSevenDaysOfMonth` helper from Task 5).

Create `client/components/buffer-widget.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatNumber } from '@/lib/format';
import type { WidgetData } from '@/lib/types';

interface BufferWidgetProps {
  widgets: WidgetData;
}

export function BufferWidget({ widgets }: BufferWidgetProps) {
  const t = useTranslations('dashboard');

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {t('pointsBuffer')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-muted-foreground">{t('pointsBuffer')}</p>
            <p className="text-xl font-bold">
              {formatNumber(widgets.pointsBuffer)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {t('pointsBufferPerHour')}
            </p>
            <p className="text-xl font-bold">
              {formatNumber(widgets.pointsBufferPerHour)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{t('pointsToNext')}</p>
            <p className="text-xl font-bold">
              {formatNumber(widgets.pointsToNext)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              {t('estimatedUnitsToNext')}
            </p>
            <p className="text-xl font-bold">
              {formatNumber(widgets.estimatedUnitsToNext)}
            </p>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{t('last7DaysNote')}</p>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add client/components/threshold-widget.tsx client/components/buffer-widget.tsx
git commit -m "feat(client): threshold and points-buffer dashboard widgets"
```

---

## Task 13: EarningsChart (shadcn Charts / Recharts)

**Files:**
- Create: `client/components/earnings-chart.tsx`

- [ ] **Step 1: Create the EarningsChart component**

Uses the shadcn `chart.tsx` primitives (from Task 3) over Recharts' `ComposedChart`: bars for daily earnings, a line for hours worked, on a shared x-axis of dates.

Create `client/components/earnings-chart.tsx`:

```tsx
'use client';

import { useTranslations } from 'next-intl';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { DailyEntryRow } from '@/lib/types';

interface EarningsChartProps {
  days: DailyEntryRow[];
}

export function EarningsChart({ days }: EarningsChartProps) {
  const t = useTranslations('dashboard');

  const chartConfig: ChartConfig = {
    earnings: {
      label: t('chartEarnings'),
      color: 'hsl(var(--primary))',
    },
    hours: {
      label: t('chartHours'),
      color: 'hsl(var(--muted-foreground))',
    },
  };

  const data = days.map((day) => ({
    date: day.date.slice(5), // MM-DD
    earnings: day.result.total,
    hours: day.hoursWorked,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('chartTitle')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <ComposedChart data={data}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
              yAxisId="earnings"
              orientation="left"
              tickLine={false}
              axisLine={false}
              width={48}
            />
            <YAxis
              yAxisId="hours"
              orientation="right"
              tickLine={false}
              axisLine={false}
              width={32}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar
              yAxisId="earnings"
              dataKey="earnings"
              fill="var(--color-earnings)"
              radius={4}
            />
            <Line
              yAxisId="hours"
              dataKey="hours"
              type="monotone"
              stroke="var(--color-hours)"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add client/components/earnings-chart.tsx
git commit -m "feat(client): earnings + hours chart using shadcn Charts/Recharts"
```

---

## Task 14: Dashboard page

**Files:**
- Create: `client/app/[locale]/dashboard/page.tsx`

The page: redirects unauthenticated/un-onboarded users, fetches `GET /entries?month=YYYY-MM`, renders a month switcher, the `MonthTable` (with `TotalsRow`), `ThresholdWidget`, conditionally `BufferWidget` (when "today" — i.e. the last day of the selected month if viewing the current month, or always when viewing a past month's last 7 days — per spec this is based on the days within the displayed month, so we show it whenever the *latest entry date* or *today* falls in the last 7 days of the displayed month), and the lazy-loaded `EarningsChart`. Uses skeletons while loading.

- [ ] **Step 1: Create the dashboard page (data loading + month switcher)**

Create `client/app/[locale]/dashboard/page.tsx`:

```tsx
'use client';

import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { MonthTable } from '@/components/month-table';
import { ThresholdWidget } from '@/components/threshold-widget';
import { BufferWidget } from '@/components/buffer-widget';
import { useAuth } from '@/lib/auth/auth-context';
import { useRouter } from '@/i18n/navigation';
import { getMonth } from '@/lib/api/entries';
import { currentMonthString, isInLastSevenDaysOfMonth, shiftMonth } from '@/lib/month';
import type { MonthResponse } from '@/lib/types';

const EarningsChart = dynamic(
  () => import('@/components/earnings-chart').then((m) => m.EarningsChart),
  { ssr: false, loading: () => <Skeleton className="h-[300px] w-full" /> },
);

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [month, setMonth] = useState(() => currentMonthString(new Date()));
  const [data, setData] = useState<MonthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/');
      return;
    }
    if (!user.onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [authLoading, user, router]);

  const load = useCallback(async (targetMonth: string) => {
    setLoading(true);
    try {
      const result = await getMonth(targetMonth);
      setData(result);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user?.onboardingCompleted) {
      load(month);
    }
  }, [authLoading, user, month, load]);

  if (authLoading || !user || !user.onboardingCompleted) {
    return null;
  }

  // Show the buffer widgets when the current real-world date falls in the
  // last 7 days of the *displayed* month (matches the spec's "last 7 days of
  // the month" rule for the points-buffer widgets).
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const isCurrentMonth = month === currentMonthString(today);
  const showBufferWidgets = isCurrentMonth && isInLastSevenDaysOfMonth(todayStr);

  return (
    <div className="flex flex-col gap-6 py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[6rem] text-center font-medium">{month}</span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ThresholdWidget widgets={data?.widgets ?? EMPTY_WIDGETS} />
        {showBufferWidgets && (
          <BufferWidget widgets={data?.widgets ?? EMPTY_WIDGETS} />
        )}
      </div>

      <Card>
        <CardContent className="pt-6">
          {loading || !data ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <MonthTable days={data.days} monthly={data.monthly} />
          )}
        </CardContent>
      </Card>

      {!loading && data && data.days.length > 0 && (
        <EarningsChart days={data.days} />
      )}
    </div>
  );
}

const EMPTY_WIDGETS = {
  currentThreshold: null,
  avgDailyHours: null,
  pointsBuffer: null,
  pointsBufferPerHour: null,
  pointsToNext: null,
  estimatedUnitsToNext: null,
};
```

- [ ] **Step 2: Manual verification**

Run: `cd client && npm run dev`
Expected: with a logged-in, onboarded user and a running server, `/uk/dashboard` shows a month label (e.g. `2026-06`), Previous/Next month buttons that refetch data, a skeleton while loading, the month table with a TOTAL row once loaded, the "Current threshold" widget, and — if today is within the last 7 days of the current month — the points-buffer widget. After the table renders, the earnings/hours chart appears below it (lazy-loaded, no SSR warning in console).

- [ ] **Step 3: Commit**

```bash
git add "client/app/[locale]/dashboard/page.tsx"
git commit -m "feat(client): dashboard page with month switcher, table, widgets, chart"
```

---

## Task 15: EntryForm and /log page (optimistic update)

**Files:**
- Create: `client/components/entry-form.tsx`
- Create: `client/app/[locale]/log/page.tsx`

The `/log` page reads an optional `?date=YYYY-MM-DD` query param (set by the dashboard's "Edit" links) to prefill the form for editing an existing day; otherwise defaults to today. On submit, it optimistically shows a success state immediately, calls `POST /entries` (upsert), and rolls back (shows the error toast) if the request fails.

- [ ] **Step 1: Create the EntryForm component**

Create `client/components/entry-form.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { upsertEntry, getMonth } from '@/lib/api/entries';
import { currentMonthString } from '@/lib/month';
import type { ProductivityMeasure, UpsertEntryDto } from '@/lib/types';

interface EntryFormProps {
  initialDate: string;
  productivityMeasure: ProductivityMeasure;
}

export function EntryForm({ initialDate, productivityMeasure }: EntryFormProps) {
  const t = useTranslations('log');

  const [date, setDate] = useState(initialDate);
  const [totalValue, setTotalValue] = useState('');
  const [hoursWorked, setHoursWorked] = useState('');
  const [nightHours, setNightHours] = useState('0');
  const [housingApplies, setHousingApplies] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadExisting() {
      setLoadingExisting(true);
      try {
        const month = currentMonthString(new Date(date));
        const result = await getMonth(month);
        if (cancelled) return;
        const existing = result.days.find((d) => d.date === date);
        if (existing) {
          setTotalValue(String(existing.totalValue));
          setHoursWorked(String(existing.hoursWorked));
          setNightHours(String(existing.nightHours));
          setHousingApplies(existing.housingApplies);
        } else {
          setTotalValue('');
          setHoursWorked('');
          setNightHours('0');
          setHousingApplies(false);
        }
      } finally {
        if (!cancelled) setLoadingExisting(false);
      }
    }

    loadExisting();
    return () => {
      cancelled = true;
    };
  }, [date]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const dto: UpsertEntryDto = {
      date,
      totalValue: Number(totalValue) || 0,
      hoursWorked: Number(hoursWorked) || 0,
      nightHours: Number(nightHours) || 0,
      housingApplies,
    };

    setSubmitting(true);
    // Optimistic: show success immediately.
    toast.success(t('saveSuccess'));

    try {
      await upsertEntry(dto);
    } catch {
      toast.error(t('saveError'));
    } finally {
      setSubmitting(false);
    }
  }

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="mx-auto max-w-lg"
    >
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="entry-date">{t('date')}</Label>
              <Input
                id="entry-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-total">{totalValueLabel}</Label>
              <Input
                id="entry-total"
                type="number"
                step="0.01"
                min="0"
                required
                value={totalValue}
                onChange={(e) => setTotalValue(e.target.value)}
                disabled={loadingExisting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-hours">{t('hoursWorked')}</Label>
              <Input
                id="entry-hours"
                type="number"
                step="0.01"
                min="0"
                required
                value={hoursWorked}
                onChange={(e) => setHoursWorked(e.target.value)}
                disabled={loadingExisting}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="entry-night-hours">{t('nightHours')}</Label>
              <Input
                id="entry-night-hours"
                type="number"
                step="0.01"
                min="0"
                value={nightHours}
                onChange={(e) => setNightHours(e.target.value)}
                disabled={loadingExisting}
              />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="entry-housing"
                checked={housingApplies}
                onCheckedChange={(checked) => setHousingApplies(checked === true)}
                disabled={loadingExisting}
              />
              <Label htmlFor="entry-housing">{t('housingApplies')}</Label>
            </div>
            <Button type="submit" className="w-full" disabled={submitting || loadingExisting}>
              {t('saveButton')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
```

- [ ] **Step 2: Create the /log page**

Create `client/app/[locale]/log/page.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { EntryForm } from '@/components/entry-form';
import { useAuth } from '@/lib/auth/auth-context';
import { useRouter } from '@/i18n/navigation';
import { getSettings } from '@/lib/api/settings';
import type { ProductivityMeasure } from '@/lib/types';

function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function LogPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [measure, setMeasure] = useState<ProductivityMeasure>('points');
  const [loadingSettings, setLoadingSettings] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/');
      return;
    }
    if (!user.onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!authLoading && user?.onboardingCompleted) {
      getSettings()
        .then((s) => setMeasure(s.productivityMeasure))
        .finally(() => setLoadingSettings(false));
    }
  }, [authLoading, user]);

  if (authLoading || !user || !user.onboardingCompleted || loadingSettings) {
    return null;
  }

  const dateParam = searchParams.get('date');
  const initialDate = dateParam ?? todayString();

  return <EntryForm initialDate={initialDate} productivityMeasure={measure} />;
}
```

- [ ] **Step 3: Manual verification**

Run: `cd client && npm run dev`
Expected: `/uk/log` shows the form prefilled with today's date and (if an entry already exists for today) its saved values; changing values and clicking "Save entry" shows an immediate success toast and persists via `POST /entries` (verify by reloading `/uk/dashboard` and seeing the updated row). Visiting `/uk/log?date=2026-06-01` (a date with an existing entry) prefills that day's values for editing.

- [ ] **Step 4: Commit**

```bash
git add client/components/entry-form.tsx "client/app/[locale]/log/page.tsx"
git commit -m "feat(client): daily entry form with optimistic save and edit-by-date"
```

---

## Task 16: ProfileForm, DeleteAccountDialog, /profile page

**Files:**
- Create: `client/components/delete-account-dialog.tsx`
- Create: `client/components/profile-form.tsx`
- Create: `client/app/[locale]/profile/page.tsx`

- [ ] **Step 1: Create the DeleteAccountDialog**

Create `client/components/delete-account-dialog.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { deleteMe } from '@/lib/api/users';
import { clearTokens } from '@/lib/auth/token-store';
import { useRouter } from '@/i18n/navigation';

export function DeleteAccountDialog() {
  const t = useTranslations('profile');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleDelete() {
    setSubmitting(true);
    try {
      await deleteMe();
      clearTokens();
      router.replace('/');
    } finally {
      setSubmitting(false);
      setOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive">{t('deleteAccountButton')}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('deleteConfirmTitle')}</DialogTitle>
          <DialogDescription>{t('deleteConfirmDescription')}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t('deleteConfirmTitle') /* reuse-free: Cancel handled below */}
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={submitting}>
            {t('deleteConfirmButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Fix the Cancel button to use the shared "cancel" key**

The previous step left a placeholder-style label on the Cancel button. Replace the `DialogFooter` block with:

```tsx
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {tCommon('cancel')}
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={submitting}>
            {t('deleteConfirmButton')}
          </Button>
        </DialogFooter>
```

And add `const tCommon = useTranslations('common');` alongside the existing `t` declaration. The full corrected file `client/components/delete-account-dialog.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { deleteMe } from '@/lib/api/users';
import { clearTokens } from '@/lib/auth/token-store';
import { useRouter } from '@/i18n/navigation';

export function DeleteAccountDialog() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleDelete() {
    setSubmitting(true);
    try {
      await deleteMe();
      clearTokens();
      router.replace('/');
    } finally {
      setSubmitting(false);
      setOpen(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive">{t('deleteAccountButton')}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('deleteConfirmTitle')}</DialogTitle>
          <DialogDescription>{t('deleteConfirmDescription')}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {tCommon('cancel')}
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={submitting}>
            {t('deleteConfirmButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 3: Create the ProfileForm component**

Create `client/components/profile-form.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { updateSettings } from '@/lib/api/settings';
import type {
  CurrentUser,
  PaymentType,
  ProductivityMeasure,
  ThresholdDef,
  UpdateSettingsDto,
  UserSettings,
} from '@/lib/types';

interface ProfileFormProps {
  user: CurrentUser;
  settings: UserSettings;
}

export function ProfileForm({ user, settings }: ProfileFormProps) {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const tOnboarding = useTranslations('onboarding');

  const [productivityMeasure, setProductivityMeasure] =
    useState<ProductivityMeasure>(settings.productivityMeasure);
  const [paymentType, setPaymentType] = useState<PaymentType>(
    settings.paymentType,
  );
  const [nightBonusEnabled, setNightBonusEnabled] = useState(
    settings.nightBonusEnabled,
  );
  const [nightBonusRate, setNightBonusRate] = useState(
    String(settings.nightBonusRate),
  );
  const [housingBonusEnabled, setHousingBonusEnabled] = useState(
    settings.housingBonusEnabled,
  );
  const [housingBonusAmount, setHousingBonusAmount] = useState(
    String(settings.housingBonusAmount),
  );
  const [thresholds, setThresholds] = useState<ThresholdDef[]>(
    settings.thresholds,
  );
  const [submitting, setSubmitting] = useState(false);

  function updateThreshold(index: number, field: keyof ThresholdDef, value: number) {
    setThresholds((prev) =>
      prev.map((th, i) => (i === index ? { ...th, [field]: value } : th)),
    );
  }

  function addThreshold() {
    setThresholds((prev) => {
      if (prev.length >= 12) return prev;
      const last = prev[prev.length - 1];
      return [
        ...prev,
        {
          level: prev.length + 1,
          minValue: last ? last.maxValue + 0.01 : 0,
          maxValue: last ? last.maxValue + 10 : 100,
          rate: last ? last.rate + 1 : 25,
        },
      ];
    });
  }

  function removeThreshold(index: number) {
    setThresholds((prev) =>
      prev.filter((_, i) => i !== index).map((th, i) => ({ ...th, level: i + 1 })),
    );
  }

  async function handleSave() {
    setSubmitting(true);
    const dto: UpdateSettingsDto = {
      productivityMeasure,
      paymentType,
      nightBonusEnabled,
      nightBonusRate: Number(nightBonusRate) || 0,
      housingBonusEnabled,
      housingBonusAmount: Number(housingBonusAmount) || 0,
      thresholds,
    };
    try {
      await updateSettings(dto);
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('accountSection')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">{t('email')}:</span>{' '}
            {user.email}
          </p>
          <p>
            <span className="text-muted-foreground">{t('displayName')}:</span>{' '}
            {user.displayName || '—'}
          </p>
          <p>
            <span className="text-muted-foreground">{t('provider')}:</span>{' '}
            {user.provider}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('settingsSection')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>{t('measureLabel')}</Label>
            <Select
              value={productivityMeasure}
              onValueChange={(v) => setProductivityMeasure(v as ProductivityMeasure)}
            >
              <SelectTrigger className="w-[220px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="points">{tOnboarding('measurePoints')}</SelectItem>
                <SelectItem value="packages">{tOnboarding('measurePackages')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>{t('paymentLabel')}</Label>
            <Select
              value={paymentType}
              onValueChange={(v) => setPaymentType(v as PaymentType)}
            >
              <SelectTrigger className="w-[220px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="per_hour">{tOnboarding('paymentPerHour')}</SelectItem>
                <SelectItem value="per_package">{tOnboarding('paymentPerPackage')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="profile-night-bonus">{t('nightBonusLabel')}</Label>
            <Switch
              id="profile-night-bonus"
              checked={nightBonusEnabled}
              onCheckedChange={setNightBonusEnabled}
            />
          </div>
          {nightBonusEnabled && (
            <div className="space-y-2">
              <Label htmlFor="profile-night-rate">{t('nightBonusRateLabel')}</Label>
              <Input
                id="profile-night-rate"
                type="number"
                step="0.01"
                min="0"
                value={nightBonusRate}
                onChange={(e) => setNightBonusRate(e.target.value)}
              />
            </div>
          )}

          <div className="flex items-center justify-between">
            <Label htmlFor="profile-housing-bonus">{t('housingBonusLabel')}</Label>
            <Switch
              id="profile-housing-bonus"
              checked={housingBonusEnabled}
              onCheckedChange={setHousingBonusEnabled}
            />
          </div>
          {housingBonusEnabled && (
            <div className="space-y-2">
              <Label htmlFor="profile-housing-amount">
                {t('housingBonusAmountLabel')}
              </Label>
              <Input
                id="profile-housing-amount"
                type="number"
                step="0.01"
                min="0"
                value={housingBonusAmount}
                onChange={(e) => setHousingBonusAmount(e.target.value)}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('thresholdsSection')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-[auto_1fr_1fr_1fr_auto] gap-2 text-xs font-medium text-muted-foreground">
            <span>{tOnboarding('thresholdLevel')}</span>
            <span>{tOnboarding('thresholdMin')}</span>
            <span>{tOnboarding('thresholdMax')}</span>
            <span>{tOnboarding('thresholdRate')}</span>
            <span />
          </div>
          {thresholds.map((th, index) => (
            <div
              key={index}
              className="grid grid-cols-[auto_1fr_1fr_1fr_auto] items-center gap-2"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-sm font-medium">
                {th.level}
              </span>
              <Input
                type="number"
                step="0.01"
                value={th.minValue}
                onChange={(e) => updateThreshold(index, 'minValue', Number(e.target.value))}
              />
              <Input
                type="number"
                step="0.01"
                value={th.maxValue}
                onChange={(e) => updateThreshold(index, 'maxValue', Number(e.target.value))}
              />
              <Input
                type="number"
                step="0.01"
                value={th.rate}
                onChange={(e) => updateThreshold(index, 'rate', Number(e.target.value))}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => removeThreshold(index)}
                disabled={thresholds.length <= 1}
              >
                {tCommon('delete')}
              </Button>
            </div>
          ))}
          {thresholds.length < 12 ? (
            <Button variant="outline" size="sm" onClick={addThreshold}>
              {tOnboarding('addThreshold')}
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">
              {tOnboarding('maxThresholdsReached')}
            </p>
          )}
        </CardContent>
      </Card>

      <Button onClick={handleSave} disabled={submitting}>
        {t('saveButton')}
      </Button>
    </div>
  );
}
```

- [ ] **Step 4: Create the /profile page**

Create `client/app/[locale]/profile/page.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ProfileForm } from '@/components/profile-form';
import { LanguageSwitcher } from '@/components/language-switcher';
import { DeleteAccountDialog } from '@/components/delete-account-dialog';
import { useAuth } from '@/lib/auth/auth-context';
import { useRouter } from '@/i18n/navigation';
import { getSettings } from '@/lib/api/settings';
import type { UserSettings } from '@/lib/types';

export default function ProfilePage() {
  const t = useTranslations('profile');
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/');
      return;
    }
    if (!user.onboardingCompleted) {
      router.replace('/onboarding');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!authLoading && user?.onboardingCompleted) {
      getSettings()
        .then(setSettings)
        .finally(() => setLoadingSettings(false));
    }
  }, [authLoading, user]);

  if (authLoading || !user || !user.onboardingCompleted) {
    return null;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>

      {loadingSettings || !settings ? (
        <div className="space-y-2">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <>
          <ProfileForm user={user} settings={settings} />

          <Card>
            <CardHeader>
              <CardTitle>{t('languageSection')}</CardTitle>
            </CardHeader>
            <CardContent>
              <LanguageSwitcher />
            </CardContent>
          </Card>

          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="text-destructive">{t('dangerZone')}</CardTitle>
            </CardHeader>
            <CardContent>
              <DeleteAccountDialog />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Manual verification**

Run: `cd client && npm run dev`
Expected: `/uk/profile` shows account info (email, name, provider), the settings form prefilled from `GET /settings`, an editable threshold table, the language switcher, and a red "Danger zone" card with "Delete account and all data". Clicking it opens a confirm dialog; "Cancel" closes it without effect; "Yes, delete permanently" calls `DELETE /users/me`, clears tokens, and redirects to `/uk`. Saving settings shows a success toast and `PUT /settings` reflects the new values on reload.

- [ ] **Step 6: Commit**

```bash
git add client/components/delete-account-dialog.tsx client/components/profile-form.tsx "client/app/[locale]/profile/page.tsx"
git commit -m "feat(client): profile page with settings form and delete-account dialog"
```

---

## Task 17: Privacy and Terms static pages

**Files:**
- Create: `client/app/[locale]/privacy/page.tsx`
- Create: `client/app/[locale]/terms/page.tsx`

Both pages are public (no auth check), statically rendered, and pull all copy from the `legal` namespace (already fully translated in Task 1 for uk/pl/en/ro). They cover: what data is collected, no third-party sharing, deletion anytime, possible future pricing with advance notice, GDPR/RODO compliance, and a contact email placeholder.

- [ ] **Step 1: Create the privacy page**

Create `client/app/[locale]/privacy/page.tsx`:

```tsx
import { useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'legal' });
  return { title: t('privacyTitle') };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'legal' });

  return (
    <div className="mx-auto max-w-2xl space-y-4 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('privacyTitle')}</h1>
      <p className="text-muted-foreground">{t('privacyIntro')}</p>

      <Card>
        <CardHeader>
          <CardTitle>{t('dataCollected')}</CardTitle>
        </CardHeader>
        <CardContent>
          <p>{t('dataCollectedList')}</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2 pt-6">
          <p>{t('noSelling')}</p>
          <p>{t('deleteAnytime')}</p>
          <p>{t('futurePricing')}</p>
          <p>{t('gdpr')}</p>
          <p>{t('contact')}</p>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">{t('lastUpdated')}</p>
    </div>
  );
}
```

Note: this is a Server Component using `getTranslations` from `next-intl/server` (not the `useTranslations` client hook), so no `'use client'` directive and no unused `useTranslations` import — remove that import. The corrected file:

```tsx
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'legal' });
  return { title: t('privacyTitle') };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'legal' });

  return (
    <div className="mx-auto max-w-2xl space-y-4 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('privacyTitle')}</h1>
      <p className="text-muted-foreground">{t('privacyIntro')}</p>

      <Card>
        <CardHeader>
          <CardTitle>{t('dataCollected')}</CardTitle>
        </CardHeader>
        <CardContent>
          <p>{t('dataCollectedList')}</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2 pt-6">
          <p>{t('noSelling')}</p>
          <p>{t('deleteAnytime')}</p>
          <p>{t('futurePricing')}</p>
          <p>{t('gdpr')}</p>
          <p>{t('contact')}</p>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">{t('lastUpdated')}</p>
    </div>
  );
}
```

- [ ] **Step 2: Create the terms page**

Create `client/app/[locale]/terms/page.tsx`:

```tsx
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Card, CardContent } from '@/components/ui/card';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'legal' });
  return { title: t('termsTitle') };
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'legal' });

  return (
    <div className="mx-auto max-w-2xl space-y-4 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('termsTitle')}</h1>
      <p className="text-muted-foreground">{t('termsIntro')}</p>

      <Card>
        <CardContent className="space-y-3 pt-6">
          <p>{t('termsUsage')}</p>
          <p>{t('termsAccounts')}</p>
          <p>{t('termsLiability')}</p>
          <p>{t('deleteAnytime')}</p>
          <p>{t('futurePricing')}</p>
          <p>{t('gdpr')}</p>
          <p>{t('contact')}</p>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">{t('lastUpdated')}</p>
    </div>
  );
}
```

- [ ] **Step 3: Add footer links to Privacy and Terms in the Header**

Add a small footer-style link row. Update `client/components/header.tsx` to also export a `Footer` component used by the locale layout. Append to `client/components/header.tsx`:

```tsx
export function Footer() {
  const t = useTranslations('legal');

  return (
    <footer className="container flex flex-wrap gap-4 border-t py-6 text-sm text-muted-foreground">
      <Link href="/privacy" className="hover:underline">
        {t('privacyTitle')}
      </Link>
      <Link href="/terms" className="hover:underline">
        {t('termsTitle')}
      </Link>
    </footer>
  );
}
```

Then update `client/app/[locale]/layout.tsx` to import and render it after `<main>`:

```tsx
import { Header, Footer } from '@/components/header';
```

```tsx
        <AuthProvider>
          <Header />
          <main className="container py-6">{children}</main>
          <Footer />
          <Toaster />
        </AuthProvider>
```

- [ ] **Step 4: Manual verification**

Run: `cd client && npm run dev`
Expected: `/uk/privacy` and `/uk/terms` render the localized legal copy (including the data-collected list, "never sold to third parties", "delete anytime", "may become paid with advance notice", GDPR/RODO mention, and `contact@example.com`). Switching locale via the language switcher re-renders both pages in pl/en/ro with the same structure. Footer links to both pages appear on every page.

- [ ] **Step 5: Commit**

```bash
git add "client/app/[locale]/privacy/page.tsx" "client/app/[locale]/terms/page.tsx" client/components/header.tsx "client/app/[locale]/layout.tsx"
git commit -m "feat(client): privacy and terms pages with footer links"
```

---

## Task 18: Dockerfile, env wiring, final build verification

**Files:**
- Create: `client/Dockerfile`
- Modify: `docker-compose.yml` (repo root, from server plan Task 14)

- [ ] **Step 1: Create the client Dockerfile**

Create `client/Dockerfile`:

```dockerfile
FROM node:20-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package*.json ./
RUN npm install

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.mjs ./next.config.mjs

EXPOSE 3000
CMD ["npm", "run", "start"]
```

Note: this app has no `public/` directory; if `npm run build` does not create one, remove the `COPY --from=builder /app/public ./public` line before building the image (Next.js does not require `public/` to exist, but `COPY` of a missing source directory fails in Docker). To keep the Dockerfile robust without conditionals, create an empty `client/public/.gitkeep` file so the directory always exists:

Run:
```bash
mkdir -p client/public && touch client/public/.gitkeep
```

- [ ] **Step 2: Update root docker-compose.yml to point at the real client build context**

The server plan's `docker-compose.yml` (Task 14) already defines a `client` service with `build: ./client` and `env_file: ./client/.env`. No changes are needed there — confirm the file at the repo root looks like this (re-create only if it differs):

```yaml
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${DB_USERNAME:-warehouse}
      POSTGRES_PASSWORD: ${DB_PASSWORD:-warehouse}
      POSTGRES_DB: ${DB_NAME:-warehouse}
    ports:
      - '5432:5432'
    volumes:
      - pgdata:/var/lib/postgresql/data

  server:
    build: ./server
    env_file: ./server/.env
    environment:
      DB_HOST: db
    depends_on:
      - db
    ports:
      - '4000:4000'

  client:
    build: ./client
    env_file: ./client/.env
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:4000
    depends_on:
      - server
    ports:
      - '3000:3000'

volumes:
  pgdata:
```

- [ ] **Step 3: Run the full test suite**

Run: `cd client && npm run test`
Expected: PASS for `lib/format.test.ts` and `lib/month.test.ts` (all cases from Task 5 green).

- [ ] **Step 4: Run a production build**

Run: `cd client && npm run build`
Expected: build completes with no TypeScript errors across all pages/components (`app/[locale]/page.tsx`, `auth/callback`, `onboarding`, `dashboard`, `log`, `profile`, `privacy`, `terms`) and no missing-module errors for `@/components/ui/*`, `@/lib/*`, `@/i18n/*`.

- [ ] **Step 5: Smoke-test the production server**

Run: `cd client && npm run start`
Expected: server starts on port 3000; `http://localhost:3000` redirects to `http://localhost:3000/uk`; the landing page renders.

- [ ] **Step 6: Commit**

```bash
git add client/Dockerfile client/public/.gitkeep docker-compose.yml
git commit -m "chore(client): Dockerfile, public dir, and docker-compose client env wiring"
```

---

## Self-Review Notes (addressed)

- **Spec coverage:**
  - Landing (login/register + Google/Facebook OAuth) → Task 7.
  - OAuth callback storing tokens and redirecting based on `onboardingCompleted` → Task 8.
  - Onboarding wizard (measure → payment → night bonus → housing bonus → up to 12 thresholds, all optional with defaults) → Task 9.
  - Dashboard: month table with `| Date | Points | Threshold | Night hours | Estimated earnings |`, TOTAL row (from `monthly`, not summed daily totals), current-threshold widget, last-7-days buffer widgets, earnings+hours chart, month switcher → Tasks 10–14.
  - `/log` add/edit daily entry with optimistic update → Task 15.
  - `/profile` settings + thresholds + language + "Delete account and all data" with confirm dialog → Task 16.
  - `/privacy` and `/terms` covering all required content (data collected, no selling, delete anytime, possible future pricing with notice, GDPR/RODO, contact placeholder) in all 4 locales → Task 17.
  - 4 locales (uk default, pl, en, ro) via next-intl locale routing → Tasks 1, 6 (LanguageSwitcher).
  - Light/dark theme via next-themes → Tasks 2, 6.
  - Manrope via `next/font` with latin/latin-ext/cyrillic subsets → Task 2.
  - Framer Motion subtle animations (150–250ms, `prefers-reduced-motion` respected) → Tasks 7, 9, 10, 11, 15.
  - shadcn Charts (Recharts) for daily earnings + hours, lazy-loaded → Tasks 13, 14.
  - Axios + JWT access (in-memory) / refresh (localStorage) with 401 retry → Task 4 (documented tradeoff).
  - Docker client image + compose wiring → Task 18.

- **Type consistency:** `lib/types.ts` (Task 4) defines `ThresholdDef`, `UserSettings`, `MonthlySummary`, `WidgetData`, `DailyEntryRow`, `MonthResponse`, etc. mirroring the server's `calculation.types.ts` exactly, and is imported unchanged by every component (`MonthTable`, `TotalsRow`, `ThresholdWidget`, `BufferWidget`, `EarningsChart`, `EntryForm`, `OnboardingWizard`, `ProfileForm`).

- **i18n consistency:** the key list is defined once (top of document) and every namespace/key appears with the same shape in `uk.json`, `pl.json`, `en.json`, `ro.json` (Task 1). `uk` is the default locale per `i18n/routing.ts`.

- **TDD coverage:** `lib/format.ts` (currency/number/hours formatting) and `lib/month.ts` (days-in-month, last-7-days-of-month, month string helpers used by the dashboard's buffer-widget visibility logic) are developed test-first with Vitest (Task 5) — these are the pure-logic units most likely to have off-by-one bugs (month boundaries, leap years, rounding/trailing zeros).

- **No placeholders:** every file referenced in the File Structure has full, real content in some task (package.json, tsconfig.json, next.config.mjs, tailwind.config.ts, globals.css, middleware.ts, i18n/routing.ts, i18n/navigation.ts, i18n/request.ts, all four message JSON files in full, axios client + interceptor, token store, AuthContext, ThemeProvider, Manrope font setup, every page.tsx under `app/[locale]/`, every named component, Dockerfile, `.env.example`). Steps that initially contained a small inconsistency (e.g. the OAuth section in the server plan's style of "replace this placeholder") were followed immediately by a corrected full-file version in the same task (Tasks 2, 16, 17) — no step ends with a TODO or "similar to above".

- **Known dependencies on the server plan:** the client assumes the server exposes exactly the endpoints listed in the header's API contract, including the `/auth/callback?access=...&refresh=...` redirect shape and the `/settings/complete-onboarding` endpoint added in server Task 13, Step 7.

