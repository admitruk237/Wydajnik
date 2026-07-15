# httpOnly cookie auth + TanStack Query adoption

Date: 2026-07-14
Branch: `feature/cookie-auth-tanstack-query` (single branch, two sequential phases)

## Problem

Tokens currently reach the client in the JSON response body (`login`/`register`/`refresh`) and, for OAuth, in the callback URL's query string (`?access=...&refresh=...`). The access token lives in a JS module variable and the refresh token in `localStorage` (`client/shared/lib/token-store.ts`). This means:

- Tokens are exposed to any JS running on the page (XSS blast radius) and, for OAuth, to browser history/referrer/server logs via the URL.
- Client-side bootstrapping (`entities/user/model/useAuthStore.ts` → `initAuth`) has to manually orchestrate `refresh` → `getMe` on every full page load, duplicating logic the browser could handle natively via cookies.
- Data fetching across the app is hand-rolled `useState`/`useEffect`, with no shared caching/loading/retry semantics.

## Goals

1. Access and refresh tokens are set by the NestJS API as `httpOnly` cookies. They never appear in any response body or URL the client-side JS can read.
2. All client → API requests authenticate via cookies (`withCredentials: true`); no client code reads or stores a token.
3. All existing client data-fetching (auth, entries, settings, users) migrates to TanStack Query.

## Non-goals

- No BFF/proxy layer — the NestJS API sets cookies directly on its own responses. Considered and rejected: a Next.js route-handler proxy in front of every endpoint would add a network hop and a duplicate endpoint surface for no benefit here, since client and server already share a same-site relationship (see Cookie attributes below).
- No dedicated CSRF-token system (double-submit cookie, per-request CSRF header). Mitigation relies on the existing strict CORS origin allowlist (`server/src/common/config/cors.config.ts`) plus all mutating endpoints requiring an `application/json` body (which forces a CORS preflight browsers won't complete for disallowed origins). Documented here as an accepted trade-off for this app's threat model (personal productivity tool, not a high-value target) — revisit if that changes.

## Server changes (NestJS)

### Cookie config

New `server/src/common/config/cookie.config.ts`, following the existing `config/` pattern (see `cors.config.ts`, `jwt.config.ts`):

```ts
import ms from 'ms';

export function cookieConfig(configService: ConfigService) {
  const isProd = configService.get('NODE_ENV') === 'production';
  const { accessTtl, refreshTtl } = jwtConfig(configService);
  return {
    access: {
      name: 'accessToken',
      path: '/',
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: ms(accessTtl), // reuses JWT_ACCESS_TTL, e.g. '900s'
    },
    refresh: {
      name: 'refreshToken',
      path: '/auth', // covers /auth/refresh and /auth/logout only
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: ms(refreshTtl), // reuses JWT_REFRESH_TTL, e.g. '7d'
    },
  };
}
```

`ms` is a new dependency (small, well-known — already a transitive dep of `jsonwebtoken` today, this makes it a direct one) so the cookie TTLs are derived from the same `JWT_ACCESS_TTL`/`JWT_REFRESH_TTL` env vars as token signing, instead of duplicating the values in a second format.

`sameSite: 'none'` requires `secure: true`, which requires HTTPS — this only activates in production. Dev (`NODE_ENV` unset) uses `Lax` + non-secure, matching today's `http://localhost` setup.

### `main.ts`

Add `app.use(cookieParser())`. New dependency: `cookie-parser` + `@types/cookie-parser` (dev dep).

### `AuthService` — unchanged contract

`register`, `login`, `refresh` keep returning `TokenPair` exactly as today. This keeps `auth.service.spec.ts` valid with no changes — the service's job (issue + persist tokens) doesn't change, only what the controller does with the result.

### `AuthController`

- `register`, `login`, `refresh` gain `@Res({ passthrough: true }) res: Response`. A new private `setAuthCookies(res, tokens: TokenPair)` helper sets both cookies via `cookieConfig`. Handlers return `undefined` (200, empty body) instead of the `TokenPair`.
- `logout` additionally calls `res.clearCookie('accessToken', { path: '/' })` and `res.clearCookie('refreshToken', { path: '/auth' })`.
- `redirectWithTokens` → renamed `redirectAfterAuth`: sets cookies via the same helper, then `res.redirect(`${clientUrl}/auth/callback`)` with **no query string**.

### `JwtStrategy` / `JwtRefreshStrategy`

`jwtFromRequest` changes from `ExtractJwt.fromAuthHeaderAsBearerToken()` to a cookie extractor:

```ts
ExtractJwt.fromExtractors([
  (req: Request) => req?.cookies?.accessToken ?? null,
])
```

(same idea for the refresh strategy, reading `refreshToken`). `JwtRefreshStrategy.validate` reads the raw refresh token from `req.cookies.refreshToken` instead of parsing the `Authorization` header.

### CORS

No change — `server/src/common/config/cors.config.ts` already sets `credentials: true` with an explicit origin allowlist (never `*`), which is required for cookies to work cross-origin.

## Client changes

### Remove token handling

- Delete `client/shared/lib/token-store.ts`.
- `client/shared/api/client.ts`: `axios.create({ baseURL: API_URL, withCredentials: true })`. Remove the request interceptor that attached `Authorization`. The 401 response interceptor keeps its refresh-and-retry shape but simplifies: `POST /auth/refresh` with `withCredentials: true` (cookie sent automatically, no manual header), retry the original request on success, otherwise let the rejection propagate — there's nothing left to "clear" client-side.

### `entities/user` — replace `useAuthStore` with TanStack Query

`client/entities/user/model/useAuthStore.ts` is deleted entirely (bootstrapping, `loading`/`hasBootstrapped` bookkeeping, and manual `refresh → getMe` orchestration are no longer needed — the cookie is sent automatically on every request, and TanStack Query owns loading/error state).

New hooks in `entities/user/api/`:
- `useMeQuery.ts` — `useQuery({ queryKey: ['me'], queryFn: getMe, retry: false })`. Replaces every `user`/`loading` read from the old store.
- `useLogoutMutation.ts` — wraps `logout()`; on success, `queryClient.setQueryData(['me'], null)`.
- `useDeleteMeMutation.ts` — wraps `deleteMe()`; on success, also sets `['me']` to `null`.

`entities/user/index.ts` public API updates to export these hooks instead of `useAuthStore`.

### `features/auth-login`

- `model/useLoginMutation.ts`, `model/useRegisterMutation.ts` — `useMutation` wrapping `login()`/`register()`. Response bodies are now empty (cookies carry the tokens), so `onSuccess` does `await queryClient.invalidateQueries({ queryKey: ['me'] })` then reads the refetched user to decide the redirect target (`/dashboard` vs `/onboarding`).
- `LoginRegisterCard.tsx` uses `useMeQuery` (for the "already logged in, redirect away" effect) + the two mutations above instead of `useAuthStore`.
- `app/[locale]/auth/callback/page.tsx` — drops `useSearchParams`/`Suspense`-for-query-params entirely (no more `?access=&refresh=`); on mount it just relies on `useMeQuery` and redirects once the user resolves (or shows the existing error state if it comes back `null`).

### Everything else onto TanStack Query

| Current (`api/*.ts` fetch fn) | New hook | Consumers to update |
|---|---|---|
| `entries.getMonth` | `useMonthQuery(month)` | `DashboardPage` |
| `entries.upsertEntry` | `useUpsertEntryMutation` | `EntryForm` |
| `entries.deleteEntry` | `useDeleteEntryMutation` | `EntryForm` / `MonthTable` |
| `settings.getSettings` | `useSettingsQuery` | `DashboardPage`, `ProfileForm` |
| `settings.updateSettings` | `useUpdateSettingsMutation` | `ProfileForm` |
| `settings.completeOnboarding` | `useCompleteOnboardingMutation` | `OnboardingWizard` |

`OnboardingWizard`'s current `refreshUser()` call becomes `queryClient.invalidateQueries({ queryKey: ['me'] })` after `useCompleteOnboardingMutation` succeeds. `DeleteAccountDialog`'s manual `deleteMe()` + `signOut()` sequence becomes a single `useDeleteMeMutation` call. `Header`'s `signOut` becomes `useLogoutMutation().mutate()`.

Query key convention: `['me']`, `['entries', month]`, `['settings']` — flat arrays, module-local constants where a key is reused across files (avoid magic-string key duplication per `code-quality.md`'s DRY rule, ≥3 repeats).

### Provider wiring

`app/providers.tsx` gains a `QueryClientProvider` (new `QueryClient` instance created once, e.g. `useState(() => new QueryClient())`) wrapping the existing `NextThemesProvider` tree. New dependency: `@tanstack/react-query`.

## Documentation updates

- `.claude/rules/api.md` currently states "no React Query in this project" — update to describe the new convention (query key style, where hooks live: `entities/*/api/` for entity-owned queries, `features/*/model/` for cross-entity mutations).
- `.claude/rules/entities.md`'s `useAuthStore` example/reference is removed, replaced with a `useMeQuery` example.

## Testing

- Server: `auth.service.spec.ts` unchanged (service contract unchanged). No new server tests needed — cookie-setting is a thin controller concern already covered implicitly by existing e2e/manual verification patterns in this repo (no controller-level spec convention exists yet for `auth.controller.ts`).
- Client: no existing tests touch auth/API (`client/**/*.test.ts` currently only covers pure `entities/entry/model` and `shared/lib` helpers). Add focused tests, per `testing.md`, for the non-trivial logic introduced: the redirect-target decision in `useLoginMutation`/`useRegisterMutation` (mock `@/shared/api/client` at the module boundary), and the 401-refresh-retry behavior of the axios interceptor.

## Rollout notes

- Existing logged-in users have a `refreshToken` in `localStorage` and no cookies. After this ships, they'll simply be logged out (their stale `localStorage` refresh token is inert — nothing reads it anymore) and need to log in again. Given the current user base (dev/personal use), no migration path is planned.
- `cookie.config.ts` branches `secure`/`sameSite` entirely on `NODE_ENV === 'production'`. A real production deploy MUST set `NODE_ENV=production` on the server AND serve both the client and server origins over HTTPS, or the `SameSite=None; Secure` cookies this branch introduces will not function — browsers silently drop `Secure` cookies over plain HTTP, and `SameSite=None` without `Secure` is rejected outright. This is not enforced by any code in this branch, only by deployment configuration; the local dev compose file (`docker-compose.yml`) intentionally stays off `NODE_ENV=production` (that would also break local dev's schema auto-sync) and is not a template for production env vars.
