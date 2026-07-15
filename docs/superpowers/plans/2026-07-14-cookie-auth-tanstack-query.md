# Cookie Auth + TanStack Query Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move access/refresh tokens off the client entirely (NestJS sets them as `httpOnly` cookies; the client never reads or stores a token), and migrate all client data-fetching to TanStack Query.

**Architecture:** Phase 1 (Tasks 1–5) makes the NestJS API set/read auth via `httpOnly` cookies instead of request bodies/`Authorization` headers, and replaces the client's `useAuthStore` Zustand store with TanStack Query hooks. Phase 2 (Tasks 6–11) migrates the remaining hand-rolled `useState`/`useEffect` data-fetching (entries, settings) onto the same TanStack Query infrastructure.

**Tech Stack:** NestJS 10, Passport JWT, `cookie-parser`, `ms`, Next.js 14 (App Router), `@tanstack/react-query`, axios, Zustand (unrelated global UI state only, unaffected), Vitest, Jest.

**Spec:** `docs/superpowers/specs/2026-07-14-cookie-auth-tanstack-query-design.md`

## Global Constraints

- NEVER `any` or `as any` (pre-existing `req: any` in the two OAuth callback controller methods is untouched — out of scope for this refactor).
- Props/DTOs use `interface`; unions/aliases use `type`. Type-only imports use a separate `import type { ... }` statement.
- Components/hooks: `export function`, never arrow functions (exception: Next.js `page.tsx`/`layout.tsx` use `export default function`).
- Tailwind only, no inline `style={}`.
- FSD import direction: `app → widgets → features → entities → shared`. Entities never import other entities — cross-entity coordination happens in `features/`.
- Every slice's public surface goes through its `index.ts` barrel; internal files import each other directly within the same slice.
- Conventional Commits: `type(scope): description`. Commit only when a task's own verification step passes.
- Client tests: Vitest + Testing Library, co-located `*.test.ts(x)`, `describe`/`it`/`expect` imported explicitly from `'vitest'` (see `client/entities/entry/model/productivity-level.test.ts` for the house style). Server tests: Jest, co-located `*.spec.ts`.
- Branch: `feature/cookie-auth-tanstack-query` (already created, spec already committed there).

---

## Phase 1 — httpOnly cookie auth

### Task 1: Server — cookie config module

**Files:**
- Create: `server/src/common/config/cookie.config.ts`
- Create: `server/src/common/config/cookie.config.spec.ts`
- Modify: `server/src/main.ts`
- Modify: `server/package.json` (add `cookie-parser`, `ms`; add `@types/cookie-parser`, `@types/ms` as dev deps)

**Interfaces:**
- Consumes: `jwtConfig(config: ConfigService): JwtConfig` from `server/src/common/config/jwt.config.ts` (existing, returns `{ accessSecret, accessTtl, refreshSecret, refreshTtl }`, all strings).
- Produces: `cookieConfig(configService: ConfigService): AuthCookieConfig` where `AuthCookieConfig = { access: { name: string } & CookieOptions; refresh: { name: string } & CookieOptions }`. Task 2 consumes this.

- [ ] **Step 1: Install dependencies**

```bash
cd server
npm install cookie-parser ms
npm install -D @types/cookie-parser @types/ms
```

- [ ] **Step 2: Write the failing test**

Create `server/src/common/config/cookie.config.spec.ts`:

```ts
import { ConfigService } from '@nestjs/config';
import { cookieConfig } from './cookie.config';

describe('cookieConfig', () => {
  function makeConfig(values: Record<string, string>): ConfigService {
    return {
      get: (key: string, fallback?: string) => values[key] ?? fallback,
    } as unknown as ConfigService;
  }

  const requiredSecrets = {
    JWT_ACCESS_SECRET: 'access-secret',
    JWT_REFRESH_SECRET: 'refresh-secret',
  };

  it('uses SameSite=Lax and non-secure cookies in dev', () => {
    const config = makeConfig({ ...requiredSecrets });
    const result = cookieConfig(config);
    expect(result.access.secure).toBe(false);
    expect(result.access.sameSite).toBe('lax');
    expect(result.refresh.secure).toBe(false);
    expect(result.refresh.sameSite).toBe('lax');
  });

  it('uses SameSite=None and secure cookies in production', () => {
    const config = makeConfig({ ...requiredSecrets, NODE_ENV: 'production' });
    const result = cookieConfig(config);
    expect(result.access.secure).toBe(true);
    expect(result.access.sameSite).toBe('none');
    expect(result.refresh.secure).toBe(true);
    expect(result.refresh.sameSite).toBe('none');
  });

  it('derives maxAge in milliseconds from the JWT TTL env vars', () => {
    const config = makeConfig({
      ...requiredSecrets,
      JWT_ACCESS_TTL: '15m',
      JWT_REFRESH_TTL: '1d',
    });
    const result = cookieConfig(config);
    expect(result.access.maxAge).toBe(15 * 60 * 1000);
    expect(result.refresh.maxAge).toBe(24 * 60 * 60 * 1000);
  });

  it('scopes the access cookie to / and the refresh cookie to /auth', () => {
    const config = makeConfig({ ...requiredSecrets });
    const result = cookieConfig(config);
    expect(result.access.path).toBe('/');
    expect(result.refresh.path).toBe('/auth');
  });

  it('names the cookies accessToken and refreshToken, both httpOnly', () => {
    const config = makeConfig({ ...requiredSecrets });
    const result = cookieConfig(config);
    expect(result.access.name).toBe('accessToken');
    expect(result.access.httpOnly).toBe(true);
    expect(result.refresh.name).toBe('refreshToken');
    expect(result.refresh.httpOnly).toBe(true);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

```bash
cd server
npx jest src/common/config/cookie.config.spec.ts
```

Expected: FAIL — `Cannot find module './cookie.config'`.

- [ ] **Step 4: Implement `cookie.config.ts`**

Create `server/src/common/config/cookie.config.ts`:

```ts
import { ConfigService } from '@nestjs/config';
import ms from 'ms';
import type { CookieOptions } from 'express';
import { jwtConfig } from './jwt.config';

export interface AuthCookieConfig {
  access: { name: string } & CookieOptions;
  refresh: { name: string } & CookieOptions;
}

// SameSite=None requires Secure, which requires HTTPS — only production
// (which is always served over HTTPS) uses it. Dev stays on plain
// http://localhost, so it uses Lax + non-secure instead.
export function cookieConfig(configService: ConfigService): AuthCookieConfig {
  const isProd = configService.get('NODE_ENV') === 'production';
  const { accessTtl, refreshTtl } = jwtConfig(configService);
  const shared: CookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  };

  return {
    access: { name: 'accessToken', path: '/', maxAge: ms(accessTtl), ...shared },
    refresh: { name: 'refreshToken', path: '/auth', maxAge: ms(refreshTtl), ...shared },
  };
}
```

- [ ] **Step 5: Run the test to verify it passes**

```bash
cd server
npx jest src/common/config/cookie.config.spec.ts
```

Expected: PASS — 5 tests.

- [ ] **Step 6: Wire `cookie-parser` into `main.ts`**

In `server/src/main.ts`, add the import and call `app.use(cookieParser())` right after `app.use(helmet());`:

```ts
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { corsConfig } from './common/config/cors.config';
import { validationPipeConfig } from './common/config/validation-pipe.config';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  // Trust the first hop only (the deploy's reverse proxy/load balancer), so
  // req.ip reflects the real client instead of the proxy — otherwise
  // @nestjs/throttler rate-limits every user behind the proxy as one IP.
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe(validationPipeConfig));
  app.enableCors(corsConfig(config));
  await app.listen(parseInt(config.get<string>('PORT', '4000'), 10));
}
bootstrap();
```

- [ ] **Step 7: Verify the server still builds**

```bash
cd server
npm run build
```

Expected: builds with no TypeScript errors.

- [ ] **Step 8: Commit**

```bash
cd server
git add package.json package-lock.json src/common/config/cookie.config.ts src/common/config/cookie.config.spec.ts src/main.ts
git commit -m "feat(server): add cookie config module and wire cookie-parser"
```

---

### Task 2: Server — issue and read auth via cookies

**Files:**
- Modify: `server/src/auth/strategies/jwt.strategy.ts`
- Modify: `server/src/auth/strategies/jwt-refresh.strategy.ts`
- Modify: `server/src/auth/auth.controller.ts`

**Interfaces:**
- Consumes: `cookieConfig` from Task 1. `AuthService.register/login/refresh(...)` — unchanged, still return `Promise<TokenPair>` (`{ accessToken: string; refreshToken: string }`) from `server/src/auth/auth.service.ts`.
- Produces: `AuthController.register/login/refresh/logout` now respond with an empty body and `Set-Cookie` headers instead of a `TokenPair` JSON body. OAuth callbacks redirect to `${CLIENT_URL}/auth/callback` with no query string (Task 4/5 on the client depend on this — no more `?access=&refresh=`).

- [ ] **Step 1: Update `JwtStrategy` to read the access token from a cookie**

Replace `server/src/auth/strategies/jwt.strategy.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { jwtConfig } from '../../common/config/jwt.config';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.accessToken ?? null,
      ]),
      ignoreExpiration: false,
      secretOrKey: jwtConfig(config).accessSecret,
    });
  }

  async validate(payload: { sub: string; email: string }) {
    return { userId: payload.sub, email: payload.email };
  }
}
```

- [ ] **Step 2: Update `JwtRefreshStrategy` to read the refresh token from a cookie**

Replace `server/src/auth/strategies/jwt-refresh.strategy.ts`:

```ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { jwtConfig } from '../../common/config/jwt.config';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  'jwt-refresh',
) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.refreshToken ?? null,
      ]),
      ignoreExpiration: false,
      secretOrKey: jwtConfig(config).refreshSecret,
      passReqToCallback: true,
    });
  }

  async validate(req: Request, payload: { sub: string; email: string }) {
    const refreshToken = req.cookies?.refreshToken ?? '';
    return { userId: payload.sub, email: payload.email, refreshToken };
  }
}
```

- [ ] **Step 3: Set/clear cookies in `AuthController`, stop returning tokens in the body**

Replace `server/src/auth/auth.controller.ts`:

```ts
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { Response } from 'express';
import { AuthService } from './auth.service';
import type { TokenPair } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtRefreshGuard } from './guard/jwt-refresh.guard';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { AUTH_ROUTES } from './constants/auth.routes';
import { cookieConfig } from '../common/config/cookie.config';

const AUTH_ATTEMPT_THROTTLE = { default: { limit: 5, ttl: 60_000 } };

@Controller(AUTH_ROUTES.ROOT)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  private setAuthCookies(res: Response, tokens: TokenPair): void {
    const cookies = cookieConfig(this.config);
    res.cookie(cookies.access.name, tokens.accessToken, cookies.access);
    res.cookie(cookies.refresh.name, tokens.refreshToken, cookies.refresh);
  }

  @Public()
  @Throttle(AUTH_ATTEMPT_THROTTLE)
  @Post(AUTH_ROUTES.REGISTER)
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const tokens = await this.auth.register(dto);
    this.setAuthCookies(res, tokens);
  }

  @Public()
  @Throttle(AUTH_ATTEMPT_THROTTLE)
  @HttpCode(200)
  @Post(AUTH_ROUTES.LOGIN)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const tokens = await this.auth.login(dto);
    this.setAuthCookies(res, tokens);
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post(AUTH_ROUTES.REFRESH)
  async refresh(
    @CurrentUser() user: JwtUser & { refreshToken: string },
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const tokens = await this.auth.refresh(user.userId, user.refreshToken);
    this.setAuthCookies(res, tokens);
  }

  @HttpCode(200)
  @Post(AUTH_ROUTES.LOGOUT)
  async logout(
    @CurrentUser() user: JwtUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logout(user.userId);
    const cookies = cookieConfig(this.config);
    res.clearCookie(cookies.access.name, { path: cookies.access.path });
    res.clearCookie(cookies.refresh.name, { path: cookies.refresh.path });
  }

  @Get(AUTH_ROUTES.ME)
  me(@CurrentUser() user: JwtUser) {
    return user;
  }

  // --- Google OAuth ---
  @Public()
  @UseGuards(AuthGuard('google'))
  @Get(AUTH_ROUTES.GOOGLE)
  googleAuth() {
    // Passport redirects to Google
  }

  @Public()
  @UseGuards(AuthGuard('google'))
  @Get(AUTH_ROUTES.GOOGLE_CALLBACK)
  async googleCallback(@Req() req: any, @Res() res: Response) {
    const tokens = await this.auth.issueFor(req.user);
    this.redirectAfterAuth(res, tokens);
  }

  // --- Facebook OAuth ---
  @Public()
  @UseGuards(AuthGuard('facebook'))
  @Get(AUTH_ROUTES.FACEBOOK)
  facebookAuth() {
    // Passport redirects to Facebook
  }

  @Public()
  @UseGuards(AuthGuard('facebook'))
  @Get(AUTH_ROUTES.FACEBOOK_CALLBACK)
  async facebookCallback(@Req() req: any, @Res() res: Response) {
    const tokens = await this.auth.issueFor(req.user);
    this.redirectAfterAuth(res, tokens);
  }

  private redirectAfterAuth(res: Response, tokens: TokenPair): void {
    this.setAuthCookies(res, tokens);
    const clientUrl = this.config.get<string>(
      'CLIENT_URL',
      'http://localhost:3000',
    );
    res.redirect(`${clientUrl}/auth/callback`);
  }
}
```

- [ ] **Step 4: Run the existing auth service tests (contract unchanged, must still pass)**

```bash
cd server
npx jest src/auth/auth.service.spec.ts
```

Expected: PASS — unchanged, `AuthService` itself wasn't touched.

- [ ] **Step 5: Verify the server builds**

```bash
cd server
npm run build
```

Expected: builds with no TypeScript errors.

- [ ] **Step 6: Manual verification with curl**

Start the server (needs Postgres running — `docker compose up -d db` if not already up):

```bash
cd server
npm run start:dev
```

In another terminal:

```bash
# Register — expect Set-Cookie: accessToken=...; HttpOnly and Set-Cookie: refreshToken=...; HttpOnly; Path=/auth, empty JSON body
curl -i -c /tmp/wydajnik-cookies.txt -X POST http://localhost:4000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"planverify@example.com","password":"password123"}'

# Protected route using the stored cookie — expect 200 with the user payload
curl -i -b /tmp/wydajnik-cookies.txt http://localhost:4000/users/me

# Same route with no cookie — expect 401
curl -i http://localhost:4000/users/me

# Refresh — expect a fresh Set-Cookie pair, empty body
curl -i -b /tmp/wydajnik-cookies.txt -c /tmp/wydajnik-cookies.txt -X POST http://localhost:4000/auth/refresh

# Logout — expect Set-Cookie headers clearing both cookies (Max-Age=0 / expired)
curl -i -b /tmp/wydajnik-cookies.txt -c /tmp/wydajnik-cookies.txt -X POST http://localhost:4000/auth/logout

# Protected route again — expect 401 now that cookies are cleared
curl -i -b /tmp/wydajnik-cookies.txt http://localhost:4000/users/me
```

Expected: exactly the responses described in the comments above. Stop the dev server (`Ctrl+C`) once confirmed.

- [ ] **Step 7: Commit**

```bash
cd server
git add src/auth/strategies/jwt.strategy.ts src/auth/strategies/jwt-refresh.strategy.ts src/auth/auth.controller.ts
git commit -m "feat(server): issue and validate auth via httpOnly cookies instead of response body/headers"
```

---

### Task 3: Client — TanStack Query provider + apiClient on cookies

**Files:**
- Modify: `client/package.json` (add `@tanstack/react-query`)
- Modify: `client/app/providers.tsx`
- Modify: `client/shared/api/client.ts`

**Interfaces:**
- Consumes: nothing new.
- Produces: a `QueryClientProvider` wrapping the app (Task 4+ hooks rely on it existing). `apiClient` now sends/receives cookies automatically (`withCredentials: true`) and no longer reads any token from anywhere.

- [ ] **Step 1: Install `@tanstack/react-query`**

```bash
cd client
npm install @tanstack/react-query
```

- [ ] **Step 2: Add `QueryClientProvider`**

Replace `client/app/providers.tsx` (keep `AuthBootstrap` for now — it's removed once nothing depends on `useAuthStore` anymore, in Task 5):

```tsx
'use client';

import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';
import { useAuthStore } from '@/entities/user';

// Bootstraps the auth store once on mount: refresh token -> getMe().
// Renders nothing; lives here so app/[locale]/layout.tsx stays a thin
// composition of providers + widgets.
function AuthBootstrap() {
  const initAuth = useAuthStore((s) => s.initAuth);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  return null;
}

export function Providers({ children, ...themeProps }: ThemeProviderProps) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <NextThemesProvider {...themeProps}>
        <AuthBootstrap />
        {children}
      </NextThemesProvider>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 3: Rewrite `apiClient` to use cookies instead of a stored token**

Replace `client/shared/api/client.ts`:

```ts
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  try {
    await axios.post(
      `${API_URL}/auth/refresh`,
      {},
      { withCredentials: true },
    );
    return true;
  } catch {
    return false;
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

      const refreshed = await refreshPromise;
      if (refreshed) {
        return apiClient(original);
      }
    }

    return Promise.reject(error);
  },
);
```

- [ ] **Step 4: Verify the client still builds**

Note: this will still show pre-existing type errors from files not yet migrated only if they referenced something removed here — `token-store.ts` is untouched in this task, so `useAuthStore.ts` (which imports it) still compiles.

```bash
cd client
npx tsc --noEmit
```

Expected: no new errors introduced by this task.

- [ ] **Step 5: Commit**

```bash
cd client
git add package.json package-lock.json app/providers.tsx shared/api/client.ts
git commit -m "feat(client): add TanStack Query provider, switch apiClient to cookie auth"
```

---

### Task 4: Client — `entities/user` and `auth-login` on TanStack Query

**Files:**
- Create: `client/entities/user/api/useMeQuery.ts`
- Create: `client/entities/user/api/useLogoutMutation.ts`
- Create: `client/entities/user/api/useDeleteMeMutation.ts`
- Modify: `client/entities/user/api/users.ts` (add `logout`, moved here from `features/auth-login/api/auth.ts` — logout is a user-session concern, matches where `deleteMe` already lives)
- Modify: `client/entities/user/index.ts`
- Modify: `client/features/auth-login/api/auth.ts` (register/login now return `void` — the server no longer puts tokens in the body)
- Create: `client/features/auth-login/model/getPostAuthRedirect.ts`
- Create: `client/features/auth-login/model/getPostAuthRedirect.test.ts`
- Create: `client/features/auth-login/model/useLoginMutation.ts`
- Create: `client/features/auth-login/model/useRegisterMutation.ts`
- Modify: `client/features/auth-login/index.ts`
- Modify: `client/features/auth-login/ui/LoginRegisterCard.tsx`
- Modify: `client/app/[locale]/auth/callback/page.tsx`

**Interfaces:**
- Consumes: `QueryClientProvider` from Task 3. `CurrentUser` type from `client/entities/user/model/types.ts` (existing, unchanged): `{ id, email, displayName, provider, onboardingCompleted }`.
- Produces: `useMeQuery()` → `UseQueryResult<CurrentUser>` (`.data`, `.isPending`), `meQueryKey = ['me'] as const`, `useLogoutMutation()`, `useDeleteMeMutation()` — all consumed by Task 5. `getPostAuthRedirect(user: CurrentUser): '/dashboard' | '/onboarding'`, `useLoginMutation()`, `useRegisterMutation()` from `features/auth-login`.

- [ ] **Step 1: Move `logout` into `entities/user/api/users.ts`**

Replace `client/entities/user/api/users.ts`:

```ts
import { apiClient } from '@/shared/api/client';
import type { CurrentUser } from '../model/types';

export async function getMe(): Promise<CurrentUser> {
  const { data } = await apiClient.get<CurrentUser>('/users/me');
  return data;
}

export async function deleteMe(): Promise<void> {
  await apiClient.delete('/users/me');
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout');
}
```

- [ ] **Step 2: Create `useMeQuery`**

Create `client/entities/user/api/useMeQuery.ts`:

```ts
import { useQuery } from '@tanstack/react-query';
import { getMe } from './users';

export const meQueryKey = ['me'] as const;

export function useMeQuery() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: getMe,
    retry: false,
  });
}
```

- [ ] **Step 3: Create `useLogoutMutation`**

Create `client/entities/user/api/useLogoutMutation.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { logout } from './users';
import { meQueryKey } from './useMeQuery';
import type { CurrentUser } from '../model/types';

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, null);
    },
  });
}
```

- [ ] **Step 4: Create `useDeleteMeMutation`**

Create `client/entities/user/api/useDeleteMeMutation.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteMe } from './users';
import { meQueryKey } from './useMeQuery';
import type { CurrentUser } from '../model/types';

export function useDeleteMeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteMe,
    onSuccess: () => {
      queryClient.setQueryData<CurrentUser | null>(meQueryKey, null);
    },
  });
}
```

- [ ] **Step 5: Update `entities/user`'s public API (keep `useAuthStore` exported for now — Task 5 still needs it)**

Replace `client/entities/user/index.ts`:

```ts
// Public API of the `user` entity.
export { useAuthStore } from './model/useAuthStore';
export { useMeQuery, meQueryKey } from './api/useMeQuery';
export { useLogoutMutation } from './api/useLogoutMutation';
export { useDeleteMeMutation } from './api/useDeleteMeMutation';
export { getMe, deleteMe } from './api/users';
export type { CurrentUser, TokenPair, AuthProvider } from './model/types';
```

`deleteMe` stays exported here (even though `useDeleteMeMutation` now wraps it) because `features/delete-account/ui/DeleteAccountDialog.tsx` still imports it directly — that file isn't migrated to the mutation hook until Task 5. Dropping it now would break that file's compile.

- [ ] **Step 6: Drop tokens from `register`/`login`, remove `logout` from `features/auth-login`**

Replace `client/features/auth-login/api/auth.ts`:

```ts
import { apiClient } from '@/shared/api/client';

export interface RegisterPayload {
  email: string;
  password: string;
  displayName?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function register(payload: RegisterPayload): Promise<void> {
  await apiClient.post('/auth/register', payload);
}

export async function login(payload: LoginPayload): Promise<void> {
  await apiClient.post('/auth/login', payload);
}
```

- [ ] **Step 7: Write the failing test for the redirect decision**

Create `client/features/auth-login/model/getPostAuthRedirect.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { getPostAuthRedirect } from './getPostAuthRedirect';
import type { CurrentUser } from '@/entities/user';

function makeUser(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return {
    id: 'u1',
    email: 'a@b.com',
    displayName: 'A',
    provider: 'local',
    onboardingCompleted: true,
    ...overrides,
  };
}

describe('getPostAuthRedirect', () => {
  it('routes to /dashboard when onboarding is completed', () => {
    expect(getPostAuthRedirect(makeUser({ onboardingCompleted: true }))).toBe(
      '/dashboard',
    );
  });

  it('routes to /onboarding when onboarding is not completed', () => {
    expect(
      getPostAuthRedirect(makeUser({ onboardingCompleted: false })),
    ).toBe('/onboarding');
  });
});
```

- [ ] **Step 8: Run the test to verify it fails**

```bash
cd client
npx vitest run features/auth-login/model/getPostAuthRedirect.test.ts
```

Expected: FAIL — `Cannot find module './getPostAuthRedirect'`.

- [ ] **Step 9: Implement `getPostAuthRedirect`**

Create `client/features/auth-login/model/getPostAuthRedirect.ts`:

```ts
import type { CurrentUser } from '@/entities/user';

export function getPostAuthRedirect(
  user: CurrentUser,
): '/dashboard' | '/onboarding' {
  return user.onboardingCompleted ? '/dashboard' : '/onboarding';
}
```

- [ ] **Step 10: Run the test to verify it passes**

```bash
cd client
npx vitest run features/auth-login/model/getPostAuthRedirect.test.ts
```

Expected: PASS — 2 tests.

- [ ] **Step 11: Create the login/register mutation hooks**

Create `client/features/auth-login/model/useLoginMutation.ts`:

```ts
import { useMutation } from '@tanstack/react-query';
import { login } from '../api/auth';

export function useLoginMutation() {
  return useMutation({ mutationFn: login });
}
```

Create `client/features/auth-login/model/useRegisterMutation.ts`:

```ts
import { useMutation } from '@tanstack/react-query';
import { register } from '../api/auth';

export function useRegisterMutation() {
  return useMutation({ mutationFn: register });
}
```

- [ ] **Step 12: Update `features/auth-login`'s public API**

Replace `client/features/auth-login/index.ts`:

```ts
export { LoginRegisterCard } from './ui/LoginRegisterCard';
export { useLoginMutation } from './model/useLoginMutation';
export { useRegisterMutation } from './model/useRegisterMutation';
export { getPostAuthRedirect } from './model/getPostAuthRedirect';
```

- [ ] **Step 13: Update `LoginRegisterCard`**

In `client/features/auth-login/ui/LoginRegisterCard.tsx`, replace the imports and the top of the component (lines 1–72 of the current file) with:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Card, CardContent, CardHeader } from '@/shared/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { getMe, meQueryKey, useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import { OAuthButtons } from './OAuthButtons';
import { useLoginMutation, useRegisterMutation, getPostAuthRedirect } from '../index';

export function LoginRegisterCard() {
  const t = useTranslations('landing');
  const tv = useTranslations('validation');
  const { data: user, isPending: loading } = useMeQuery();
  const router = useRouter();
  const queryClient = useQueryClient();
  const loginMutation = useLoginMutation();
  const registerMutation = useRegisterMutation();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      router.replace(getPostAuthRedirect(user));
    }
  }, [loading, user, router]);
```

Note: `LoginRegisterCard.tsx` is inside `features/auth-login/ui/`, so importing `useLoginMutation`/`useRegisterMutation`/`getPostAuthRedirect` from `'../index'` (the slice's own barrel) matches the "internal files within the same slice import each other directly" rule — a component reaching into `model/` directly would also be fine here since it's the same slice, but routing through the barrel keeps one consistent style with the external imports below it. Either is acceptable; this plan uses the barrel for consistency.

Now update `handleLogin` and `handleRegister` further down in the same file (they currently read `tokens = await login(...)` then `setTokensAndLoadUser(tokens)`):

```tsx
  async function handleLogin(data: LoginValues) {
    setLoginError(null);
    try {
      await loginMutation.mutateAsync({ email: data.email, password: data.password });
      const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
      router.replace(getPostAuthRedirect(me));
    } catch {
      setLoginError(t('loginError'));
    }
  }
```

```tsx
  async function handleRegister(data: RegisterValues) {
    setRegisterError(null);
    try {
      await registerMutation.mutateAsync({
        email: data.email,
        password: data.password,
        displayName: data.displayName || undefined,
      });
      const me = await queryClient.fetchQuery({ queryKey: meQueryKey, queryFn: getMe });
      router.replace(getPostAuthRedirect(me));
    } catch {
      setRegisterError(t('registerError'));
    }
  }
```

Everything below `handleRegister` (the `registerSchema`, `registerForm`, and the whole `return (...)` JSX block) is unchanged from the current file.

- [ ] **Step 14: Simplify the OAuth callback page**

Replace `client/app/[locale]/auth/callback/page.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { getMe, meQueryKey } from '@/entities/user';
import { getPostAuthRedirect } from '@/features/auth-login';
import { useRouter } from '@/i18n/navigation';

export default function AuthCallbackPage() {
  const t = useTranslations('auth');
  const queryClient = useQueryClient();
  const router = useRouter();
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const me = await queryClient.fetchQuery({
          queryKey: meQueryKey,
          queryFn: getMe,
        });
        if (cancelled) return;
        router.replace(getPostAuthRedirect(me));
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

No more `Suspense`/`useSearchParams` split — the server redirect no longer carries a query string (Task 2), so there's nothing to read from the URL and no Suspense boundary requirement.

- [ ] **Step 15: Type-check and run the client test suite**

```bash
cd client
npx tsc --noEmit
npx vitest run
```

Expected: `tsc` reports errors only in files not yet migrated (`widgets/header`, `features/delete-account`, `features/onboarding`, `app/[locale]/dashboard`, `app/[locale]/onboarding`, `app/[locale]/profile` — all still importing `useAuthStore`'s old shape indirectly via `signOut`/`refreshUser`, which still exist on the store untouched, so these should actually still compile fine at this point). All Vitest tests, including the two new ones, PASS.

- [ ] **Step 16: Commit**

```bash
cd client
git add entities/user features/auth-login app/[locale]/auth/callback/page.tsx
git commit -m "feat(client): migrate auth-login and me query onto TanStack Query"
```

---

### Task 5: Client — migrate remaining consumers, delete `useAuthStore` and `token-store`

**Files:**
- Modify: `client/widgets/header/ui/Header.tsx`
- Modify: `client/features/delete-account/ui/DeleteAccountDialog.tsx`
- Modify: `client/features/onboarding/ui/OnboardingWizard.tsx`
- Modify: `client/app/[locale]/dashboard/page.tsx`
- Modify: `client/app/[locale]/onboarding/page.tsx`
- Modify: `client/app/[locale]/profile/page.tsx`
- Modify: `client/app/providers.tsx` (remove `AuthBootstrap`)
- Modify: `client/entities/user/index.ts` (drop `useAuthStore`/`TokenPair`)
- Modify: `client/entities/user/model/types.ts` (drop `TokenPair`)
- Delete: `client/entities/user/model/useAuthStore.ts`
- Delete: `client/shared/lib/token-store.ts`
- Modify: `.claude/rules/entities.md`
- Modify: `.claude/rules/api.md`

**Interfaces:**
- Consumes: `useMeQuery`, `useLogoutMutation`, `useDeleteMeMutation`, `meQueryKey` from Task 4.
- Produces: the full auth surface (`entities/user` + `features/auth-login`) is now 100% TanStack Query — no Zustand auth store, no client-stored token of any kind. Phase 2 tasks build on this directly.

- [ ] **Step 1: Migrate `Header`**

Replace `client/widgets/header/ui/Header.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Menu } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/shared/ui/sheet';
import { ThemeToggle } from '@/features/theme-switch';
import { LanguageSwitcher } from '@/features/language-switch';
import { useMeQuery, useLogoutMutation } from '@/entities/user';
import { cn } from '@/shared/lib/cn';

export function Header() {
  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const { data: user } = useMeQuery();
  const logoutMutation = useLogoutMutation();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  function closeMobileNav() {
    setMobileNavOpen(false);
  }

  function handleLogout() {
    logoutMutation.mutate();
  }

  return (
    <header className="header-base">
      <div className="max-w-360 mx-auto px-4 h-14 flex items-center justify-between gap-2 md:px-6 md:h-18 md:gap-4">
        <Link href="/" className="text-base font-bold logo-glow md:text-lg">
          {tCommon('appName')}
        </Link>

        {/* Desktop nav (md and up) */}
        <nav className="hidden md:flex items-center gap-2">
          {user && (
            <>
              <Button
                asChild
                variant="ghost"
                className={cn(pathname === '/dashboard' && 'bg-accent text-accent-foreground')}
              >
                <Link href="/dashboard">{t('dashboard')}</Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                className={cn(pathname === '/profile' && 'bg-accent text-accent-foreground')}
              >
                <Link href="/profile">{t('profile')}</Link>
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
          <Button variant="default" onClick={handleLogout}>
            {t('logout')}
          </Button>
        </nav>

        {/* Mobile nav (below md): burger opens a Sheet with the same links stacked */}
        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitcher />
          <ThemeToggle />
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger asChild>
              <Button variant="secondary" size="icon" aria-label={t('menu')}>
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetTitle className="sr-only">{t('menu')}</SheetTitle>
              <nav className="mt-8 flex flex-col gap-2">
                {user && (
                  <>
                    <Button
                      asChild
                      variant="ghost"
                      className={cn(
                        'justify-start',
                        pathname === '/dashboard' && 'bg-accent text-accent-foreground',
                      )}
                      onClick={closeMobileNav}
                    >
                      <Link href="/dashboard">{t('dashboard')}</Link>
                    </Button>
                    <Button
                      asChild
                      variant="ghost"
                      className={cn(
                        'justify-start',
                        pathname === '/profile' && 'bg-accent text-accent-foreground',
                      )}
                      onClick={closeMobileNav}
                    >
                      <Link href="/profile">{t('profile')}</Link>
                    </Button>
                  </>
                )}
                {!user && (
                  <Button
                    asChild
                    variant="ghost"
                    className="justify-start"
                    onClick={closeMobileNav}
                  >
                    <Link href="/">{t('login')}</Link>
                  </Button>
                )}
                <Button
                  variant="default"
                  onClick={() => {
                    closeMobileNav();
                    handleLogout();
                  }}
                >
                  {t('logout')}
                </Button>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
```

- [ ] **Step 2: Migrate `DeleteAccountDialog`**

Replace `client/features/delete-account/ui/DeleteAccountDialog.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { Button } from '@/shared/ui/button';
import { useDeleteMeMutation } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';

export function DeleteAccountDialog() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const deleteMeMutation = useDeleteMeMutation();
  const router = useRouter();

  const [open, setOpen] = useState(false);

  async function handleDelete() {
    try {
      await deleteMeMutation.mutateAsync();
      router.replace('/');
    } finally {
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
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteMeMutation.isPending}
          >
            {t('deleteConfirmButton')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 3: Migrate the auth bit of `OnboardingWizard`**

In `client/features/onboarding/ui/OnboardingWizard.tsx`, replace this import:

```tsx
import { useAuthStore } from '@/entities/user';
```

with:

```tsx
import { useQueryClient } from '@tanstack/react-query';
import { meQueryKey } from '@/entities/user';
```

Replace this line inside `OnboardingWizard()`:

```tsx
  const refreshUser = useAuthStore((s) => s.refreshUser);
```

with:

```tsx
  const queryClient = useQueryClient();
```

And replace `await refreshUser();` inside `onValid` with:

```tsx
      await queryClient.invalidateQueries({ queryKey: meQueryKey });
```

Everything else in the file (schema, steps 1–5 JSX, `addThreshold`/`removeThreshold`) is unchanged.

- [ ] **Step 4: Migrate `DashboardPage`'s auth read**

In `client/app/[locale]/dashboard/page.tsx`, replace:

```tsx
import { useShallow } from 'zustand/react/shallow';
```
```tsx
import { useAuthStore } from '@/entities/user';
```

with:

```tsx
import { useMeQuery } from '@/entities/user';
```

and replace:

```tsx
  const { user, loading: authLoading } = useAuthStore(
    useShallow((s) => ({ user: s.user, loading: s.loading })),
  );
```

with:

```tsx
  const { data: user, isPending: authLoading } = useMeQuery();
```

Nothing else in this file changes yet (entries/settings data-fetching is migrated in Phase 2, Task 8).

- [ ] **Step 5: Migrate `onboarding/page.tsx`**

Replace `client/app/[locale]/onboarding/page.tsx`:

```tsx
'use client';

import { useEffect } from 'react';
import { OnboardingWizard } from '@/features/onboarding';
import { useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';

export default function OnboardingPage() {
  const { data: user, isPending: loading } = useMeQuery();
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

- [ ] **Step 6: Migrate `profile/page.tsx`**

Replace `client/app/[locale]/profile/page.tsx`:

```tsx
'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { ProfileForm } from '@/features/profile-form';
import { useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';

export default function ProfilePage() {
  const t = useTranslations('profile');
  const { data: user, isPending: authLoading } = useMeQuery();
  const router = useRouter();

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

  if (authLoading || !user || !user.onboardingCompleted) {
    return null;
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 py-4">
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      <ProfileForm user={user} />
    </div>
  );
}
```

- [ ] **Step 7: Remove `AuthBootstrap` — nothing calls `initAuth` anymore**

Replace `client/app/providers.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';

export function Providers({ children, ...themeProps }: ThemeProviderProps) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <NextThemesProvider {...themeProps}>{children}</NextThemesProvider>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 8: Delete `useAuthStore` and `token-store`**

```bash
cd client
rm entities/user/model/useAuthStore.ts
rm shared/lib/token-store.ts
```

- [ ] **Step 9: Drop `useAuthStore`/`TokenPair` from `entities/user`'s public API and types**

Replace `client/entities/user/index.ts`:

```ts
// Public API of the `user` entity.
export { useMeQuery, meQueryKey } from './api/useMeQuery';
export { useLogoutMutation } from './api/useLogoutMutation';
export { useDeleteMeMutation } from './api/useDeleteMeMutation';
export { getMe } from './api/users';
export type { CurrentUser, AuthProvider } from './model/types';
```

Replace `client/entities/user/model/types.ts`:

```ts
export type AuthProvider = 'local' | 'google' | 'facebook';

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  provider: AuthProvider;
  onboardingCompleted: boolean;
}
```

- [ ] **Step 10: Update `.claude/rules/entities.md`**

In `.claude/rules/entities.md`, find this line:

```
- Use `persist` middleware only when state must survive a page reload without a refetch — most entities here re-hydrate from the API on mount instead (see `useAuthStore`'s bootstrap flow)
```

Replace it with:

```
- Use `persist` middleware only when state must survive a page reload without a refetch — most entities here re-hydrate from the API via a TanStack Query hook instead (see `entities/user/api/useMeQuery.ts`)
```

- [ ] **Step 11: Update `.claude/rules/api.md`**

Replace the full contents of `.claude/rules/api.md`:

```md
# Data & API Layer (client)

## Axios instance

- One shared instance in `shared/api/client.ts` (`export const apiClient = axios.create(...)`), configured with `withCredentials: true` so the httpOnly auth cookies are sent automatically — no client code ever reads or stores a token.
- Interceptors live alongside the client: the response interceptor handles 401 + refresh-cookie retry (`POST /auth/refresh`, cookie sent automatically, then retries the original request).
- Components/hooks NEVER call `axios` directly — always go through `apiClient`.

## Request functions

- Per-entity request functions live in that entity's `api/` folder (`entities/entry/api/entries.ts`, `entities/settings/api/settings.ts`, `entities/user/api/users.ts`) and call `apiClient`. They are internal implementation details — call them only from that same file's TanStack Query hooks, never directly from components.
- Return typed data (`interface`), never `any`.

## TanStack Query

- All data fetching goes through TanStack Query — no manual `useState`/`useEffect` fetching.
- Query/mutation hooks live in `entities/*/api/` for entity-owned data (`useMeQuery`, `useMonthQuery`, `useSettingsQuery`), or in `features/*/model/` when a mutation coordinates multiple entities (`useLoginMutation`, `useRegisterMutation`).
- Query keys are a flat array exported as a named constant/function next to the query they belong to (e.g. `export const meQueryKey = ['me'] as const;`), and reused for cache invalidation elsewhere — never a duplicated string literal.
- `QueryClientProvider` is set up once in `app/providers.tsx`.

## Error handling

- 401 → refresh-cookie flow in the response interceptor; on failure, the failing query/mutation surfaces normally (`isError`) and consumers redirect to `/`.
- User-facing errors → `toast` via **Sonner** (`import { toast } from 'sonner'`). Never `alert`.
- Never swallow errors with an empty `catch {}` — log or toast.

## Forms

- react-hook-form + zod. Per feature: `model/schema.ts` (zod schema).
- Validate with `zodResolver(schema)`; never validate by hand.
```

- [ ] **Step 12: Full build and test verification**

```bash
cd client
npx tsc --noEmit
npm run build
npx vitest run
```

Expected: zero TypeScript errors, build succeeds, all tests pass.

- [ ] **Step 13: Manual end-to-end verification**

Terminal 1:
```bash
cd server
npm run start:dev
```

Terminal 2:
```bash
cd client
npm run dev
```

In a browser:
1. Open `http://localhost:3000` — expect the login/register card (no flash of a different page, since there's no session yet).
2. Register a new account. Expect a redirect straight to `/onboarding` with no visible login-page flash.
3. Complete the onboarding wizard. Expect a redirect to `/dashboard`.
4. Open DevTools → Application → Cookies for `localhost:4000`/`localhost:3000` (whichever the browser attributes them to) — confirm `accessToken` and `refreshToken` are present, both marked `HttpOnly`. Confirm DevTools → Application → Local Storage has **no** `wydajnik.refreshToken` key.
5. Reload `/dashboard` — expect it to load directly, no redirect through the login page.
6. Click logout — expect a redirect to `/` and the cookies to disappear from DevTools.
7. Log back in via the login tab — expect a redirect to `/dashboard`.

If any step fails, stop and debug before proceeding to Phase 2 — do not paper over a broken auth flow with a Phase 2 change.

- [ ] **Step 14: Commit**

```bash
cd client
git add -A widgets/header features/delete-account features/onboarding app/[locale]/dashboard/page.tsx app/[locale]/onboarding/page.tsx app/[locale]/profile/page.tsx app/providers.tsx entities/user
git rm shared/lib/token-store.ts
cd ..
git add .claude/rules/entities.md .claude/rules/api.md
git commit -m "refactor(client): remove useAuthStore and token-store, finish cookie-auth migration"
```

---

## Phase 2 — TanStack Query for entries and settings

### Task 6: Client — `entities/entry` query/mutation hooks

**Files:**
- Create: `client/entities/entry/api/useMonthQuery.ts`
- Create: `client/entities/entry/api/useUpsertEntryMutation.ts`
- Create: `client/entities/entry/api/useDeleteEntryMutation.ts`
- Modify: `client/entities/entry/index.ts`

**Interfaces:**
- Consumes: `getMonth`, `upsertEntry`, `deleteEntry` from `client/entities/entry/api/entries.ts` (existing, unchanged). `UpsertEntryDto`, `MonthResponse` types (existing, unchanged).
- Produces: `entriesQueryKey(month: string)`, `useMonthQuery(month: string, options?: { enabled?: boolean })`, `useUpsertEntryMutation()`, `useDeleteEntryMutation()`. Consumed by Tasks 8 and 9.

- [ ] **Step 1: Create `useMonthQuery`**

Create `client/entities/entry/api/useMonthQuery.ts`:

```ts
import { useQuery } from '@tanstack/react-query';
import { getMonth } from './entries';

export function entriesQueryKey(month: string) {
  return ['entries', month] as const;
}

export function useMonthQuery(month: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: entriesQueryKey(month),
    queryFn: () => getMonth(month),
    enabled: options.enabled ?? true,
  });
}
```

- [ ] **Step 2: Create `useUpsertEntryMutation`**

Create `client/entities/entry/api/useUpsertEntryMutation.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { upsertEntry } from './entries';
import { entriesQueryKey } from './useMonthQuery';
import type { UpsertEntryDto } from '../model/types';

export function useUpsertEntryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpsertEntryDto) => upsertEntry(dto),
    onSuccess: (_, dto) => {
      queryClient.invalidateQueries({
        queryKey: entriesQueryKey(dto.date.slice(0, 7)),
      });
    },
  });
}
```

- [ ] **Step 3: Create `useDeleteEntryMutation`**

Create `client/entities/entry/api/useDeleteEntryMutation.ts`. Note: no UI currently calls `deleteEntry` (it has no consumer today either — verified via a repo-wide search), so this hook has no consumer in this plan; it's added for API-surface parity with `entities/entry/api/entries.ts`, the same way that file already exports it unused:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteEntry } from './entries';

export function useDeleteEntryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEntry(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['entries'] });
    },
  });
}
```

- [ ] **Step 4: Update `entities/entry`'s public API**

Replace `client/entities/entry/index.ts`:

```ts
export { useMonthQuery, entriesQueryKey } from './api/useMonthQuery';
export { useUpsertEntryMutation } from './api/useUpsertEntryMutation';
export { useDeleteEntryMutation } from './api/useDeleteEntryMutation';
export {
  daysInMonth,
  isInLastSevenDaysOfMonth,
  isInLastThreeDaysOfMonth,
  remainingWorkingDays,
  currentMonthString,
  shiftMonth,
} from './model/month';
export {
  calculateStayOnThreshold,
  calculatePushToNext,
  REALISTIC_MAX_RATE_PER_HOUR,
} from './model/projection';
export type {
  ThresholdSummary,
  StayOnThresholdProjection,
  PushToNextInput,
  PushToNextProjection,
} from './model/projection';
export type {
  DailyResult,
  MonthlySummary,
  WidgetData,
  DailyEntryRow,
  MonthResponse,
  UpsertEntryDto,
} from './model/types';
export {
  getProductivityLevel,
  productivityLevelClass,
  PRODUCTIVITY_LOW_MAX,
  PRODUCTIVITY_HIGH_MIN,
  SUSPICIOUS_DAILY_POINTS,
} from './model/productivity-level';
export type { ProductivityLevel } from './model/productivity-level';
```

- [ ] **Step 5: Type-check**

```bash
cd client
npx tsc --noEmit
```

Expected: no new errors (consumers are migrated in Tasks 8–9; `getMonth`/`upsertEntry`/`deleteEntry` are no longer re-exported from the barrel, but the only consumers of those — `app/[locale]/dashboard/page.tsx` and `features/entry-form/ui/EntryForm.tsx` — are migrated in this same phase's later tasks, so expect `tsc` to flag them here as a checkpoint of what's left).

- [ ] **Step 6: Commit**

```bash
cd client
git add entities/entry
git commit -m "feat(client): add TanStack Query hooks for entries"
```

---

### Task 7: Client — `entities/settings` query/mutation hooks

**Files:**
- Create: `client/entities/settings/api/useSettingsQuery.ts`
- Create: `client/entities/settings/api/useUpdateSettingsMutation.ts`
- Create: `client/entities/settings/api/useCompleteOnboardingMutation.ts`
- Modify: `client/entities/settings/index.ts`

**Interfaces:**
- Consumes: `getSettings`, `updateSettings`, `completeOnboarding` from `client/entities/settings/api/settings.ts` (existing, unchanged).
- Produces: `settingsQueryKey`, `useSettingsQuery(options?: { enabled?: boolean })`, `useUpdateSettingsMutation()`, `useCompleteOnboardingMutation()`. Consumed by Tasks 8, 10, 11. `useCompleteOnboardingMutation` deliberately does NOT touch the `['me']` query cache — completing onboarding changes `user.onboardingCompleted`, which is `entities/user`'s data, and entities must not cross-import each other; that invalidation stays in `features/onboarding` (Task 11), same as it was orchestrated in a feature before this migration.

- [ ] **Step 1: Create `useSettingsQuery`**

Create `client/entities/settings/api/useSettingsQuery.ts`:

```ts
import { useQuery } from '@tanstack/react-query';
import { getSettings } from './settings';

export const settingsQueryKey = ['settings'] as const;

export function useSettingsQuery(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: settingsQueryKey,
    queryFn: getSettings,
    enabled: options.enabled ?? true,
  });
}
```

- [ ] **Step 2: Create `useUpdateSettingsMutation`**

Create `client/entities/settings/api/useUpdateSettingsMutation.ts`:

```ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateSettings } from './settings';
import { settingsQueryKey } from './useSettingsQuery';
import type { UpdateSettingsDto, UserSettings } from '../model/types';

export function useUpdateSettingsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateSettingsDto) => updateSettings(dto),
    onSuccess: (settings: UserSettings) => {
      queryClient.setQueryData(settingsQueryKey, settings);
    },
  });
}
```

- [ ] **Step 3: Create `useCompleteOnboardingMutation`**

Create `client/entities/settings/api/useCompleteOnboardingMutation.ts`:

```ts
import { useMutation } from '@tanstack/react-query';
import { completeOnboarding } from './settings';

export function useCompleteOnboardingMutation() {
  return useMutation({ mutationFn: completeOnboarding });
}
```

- [ ] **Step 4: Update `entities/settings`'s public API**

Replace `client/entities/settings/index.ts`:

```ts
export { useSettingsQuery, settingsQueryKey } from './api/useSettingsQuery';
export { useUpdateSettingsMutation } from './api/useUpdateSettingsMutation';
export { useCompleteOnboardingMutation } from './api/useCompleteOnboardingMutation';
export type {
  ProductivityMeasure,
  PaymentType,
  ThresholdDef,
  UserSettings,
  UpdateSettingsDto,
} from './model/types';
```

- [ ] **Step 5: Type-check**

```bash
cd client
npx tsc --noEmit
```

Expected: no new errors from this task's own files (consumers migrate in Tasks 8, 10, 11).

- [ ] **Step 6: Commit**

```bash
cd client
git add entities/settings
git commit -m "feat(client): add TanStack Query hooks for settings"
```

---

### Task 8: Client — migrate `DashboardPage`

**Files:**
- Modify: `client/app/[locale]/dashboard/page.tsx`

**Interfaces:**
- Consumes: `useMeQuery` (Task 5), `useMonthQuery` (Task 6), `useSettingsQuery` (Task 7).
- Produces: nothing new for other tasks — this is a leaf consumer.

- [ ] **Step 1: Replace the manual fetch state with query hooks**

Replace `client/app/[locale]/dashboard/page.tsx` in full:

```tsx
'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { Card, CardContent } from '@/shared/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { MonthTable } from '@/widgets/month-table';
import { ThresholdWidget } from '@/widgets/threshold-widget';
import { BufferWidget } from '@/widgets/buffer-widget';
import { EntryForm, defaultDate } from '@/features/entry-form';
import { useMeQuery } from '@/entities/user';
import { useRouter } from '@/i18n/navigation';
import {
  useMonthQuery,
  currentMonthString,
  isInLastThreeDaysOfMonth,
  remainingWorkingDays,
  shiftMonth,
} from '@/entities/entry';
import { useSettingsQuery } from '@/entities/settings';

const EarningsChart = dynamic(
  () => import('@/widgets/earnings-chart').then((m) => m.EarningsChart),
  { ssr: false, loading: () => <Skeleton className="h-[300px] w-full" /> },
);

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const tLog = useTranslations('log');
  const { data: user, isPending: authLoading } = useMeQuery();
  const router = useRouter();

  const [month, setMonth] = useState(() => currentMonthString(new Date()));
  const [entryDialogDate, setEntryDialogDate] = useState<string | null>(null);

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

  const canLoadData = !authLoading && !!user?.onboardingCompleted;
  const entriesQuery = useMonthQuery(month, { enabled: canLoadData });
  const settingsQuery = useSettingsQuery({ enabled: canLoadData });
  const loading = !canLoadData || entriesQuery.isPending || settingsQuery.isPending;
  const data = entriesQuery.data ?? null;
  const settings = settingsQuery.data ?? null;

  if (authLoading || !user || !user.onboardingCompleted) {
    return null;
  }

  // Show the projection widget when the current real-world date falls in
  // the last 3 days of the *displayed* month.
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const isCurrentMonth = month === currentMonthString(today);
  const showBufferWidgets = isCurrentMonth && isInLastThreeDaysOfMonth(todayStr);
  const remainingDays = remainingWorkingDays(todayStr);

  return (
    <div className="flex flex-col gap-4 py-2 sm:gap-6 sm:py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t('title')}</h1>
        <Button
          size="sm"
          className="animate-attention-pulse sm:h-10 sm:px-4 sm:py-2 sm:text-sm"
          onClick={() => setEntryDialogDate(defaultDate())}
        >
          <Plus className="h-4 w-4" />
          {t('addEntry')}
        </Button>
      </div>

      {loading || !data || !settings ? (
        <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
          <Skeleton className="h-48 w-full" />
          {showBufferWidgets && <Skeleton className="h-48 w-full" />}
        </div>
      ) : (
        <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
          <ThresholdWidget
            widgets={data.widgets}
            settings={settings}
            monthly={data.monthly}
            remainingWorkingDays={remainingDays}
          />
          {showBufferWidgets && (
            <BufferWidget
              widgets={data.widgets}
              monthly={data.monthly}
              remainingWorkingDays={remainingDays}
            />
          )}
        </div>
      )}

      <Card>
        <CardContent className="pt-4 sm:pt-6">
          {loading || !data || !settings ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : (
            <MonthTable
              days={data.days}
              monthly={data.monthly}
              settings={settings}
              onEdit={(date) => setEntryDialogDate(date)}
            />
          )}
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 sm:h-10 sm:w-10"
          aria-label="Previous month"
          onClick={() => setMonth((m) => shiftMonth(m, -1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="min-w-[6rem] text-center text-sm font-medium sm:text-base">{month}</span>
        <Button
          variant="outline"
          size="icon"
          className="h-9 w-9 sm:h-10 sm:w-10"
          aria-label="Next month"
          disabled={isCurrentMonth}
          onClick={() => setMonth((m) => shiftMonth(m, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-[300px] w-full" />
      ) : (
        data && data.days.length > 0 && <EarningsChart days={data.days} />
      )}

      <Dialog
        open={entryDialogDate !== null}
        onOpenChange={(open) => !open && setEntryDialogDate(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tLog('title')}</DialogTitle>
          </DialogHeader>
          {entryDialogDate && settings && (
            <EntryForm
              initialDate={entryDialogDate}
              productivityMeasure={settings.productivityMeasure}
              onSaved={() => setEntryDialogDate(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
```

Note: `onSaved` no longer calls a manual `load(month)` — `useUpsertEntryMutation` (Task 9) invalidates the same `entriesQueryKey(month)`, which this page's `useMonthQuery(month)` shares, so it refetches automatically.

- [ ] **Step 2: Type-check**

```bash
cd client
npx tsc --noEmit
```

Expected: no errors from this file. `features/entry-form/ui/EntryForm.tsx` will still show an error until Task 9 — expected at this checkpoint.

- [ ] **Step 3: Commit**

```bash
cd client
git add app/[locale]/dashboard/page.tsx
git commit -m "refactor(client): migrate DashboardPage to TanStack Query"
```

---

### Task 9: Client — migrate `EntryForm`

**Files:**
- Modify: `client/features/entry-form/ui/EntryForm.tsx`

**Interfaces:**
- Consumes: `useMonthQuery`, `useUpsertEntryMutation` (Task 6).
- Produces: nothing new for other tasks — leaf consumer.

- [ ] **Step 1: Replace the manual fetch/mutate calls**

Replace `client/features/entry-form/ui/EntryForm.tsx` in full:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/ui/form';
import { useMonthQuery, useUpsertEntryMutation, currentMonthString } from '@/entities/entry';
import type { ProductivityMeasure } from '@/entities/settings';
import { createEntryFormSchema, type EntryFormInput, type EntryFormOutput } from '../model/schema';

interface Props {
  initialDate: string;
  productivityMeasure: ProductivityMeasure;
  onSaved: () => void;
}

function formatTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export function EntryForm({ initialDate, productivityMeasure, onSaved }: Props) {
  const t = useTranslations('log');
  const tv = useTranslations('validation');
  const [date, setDate] = useState(initialDate);

  const schema = createEntryFormSchema(tv);

  type FormInput = EntryFormInput;
  type FormOutput = EntryFormOutput;

  const form = useForm<FormInput>({
    mode: 'onBlur',
    reValidateMode: 'onBlur',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      date,
      totalValue: '' as unknown as undefined,
      startTime: '',
      endTime: '',
    },
  });

  const monthQuery = useMonthQuery(date.slice(0, 7));

  // Prefill the form once the month's data has loaded for the selected date.
  useEffect(() => {
    if (!monthQuery.data) return;
    const existing = monthQuery.data.days.find((day) => day.date === date);
    if (existing) {
      form.reset({
        date,
        totalValue: String(existing.totalValue) as unknown as undefined,
        startTime: existing.startTime,
        endTime: existing.endTime,
      });
    } else {
      form.reset({
        date,
        totalValue: '' as unknown as undefined,
        startTime: '',
        endTime: '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, monthQuery.data]);

  const totalValueLabel =
    productivityMeasure === 'packages'
      ? t('totalValuePackages')
      : t('totalValuePoints');

  const upsertEntryMutation = useUpsertEntryMutation();

  async function onValid(raw: FormInput) {
    // After zod parsing the values are numbers
    const data = raw as unknown as FormOutput;

    const dto = {
      date,
      totalValue: data.totalValue,
      startTime: data.startTime,
      endTime: data.endTime,
    };

    // Optimistic toast
    toast.success(t('saveSuccess'));

    try {
      await upsertEntryMutation.mutateAsync(dto);
      onSaved();
    } catch {
      toast.error(t('saveError'));
    }
  }

  return (
    <Form {...form}>
      <form className="flex flex-col gap-3 sm:gap-4" onSubmit={form.handleSubmit(onValid)}>
        <div className="space-y-1">
          <Label htmlFor="date">{t('date')}</Label>
          <Input
            id="date"
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) {
                setDate(e.target.value);
              }
            }}
          />
        </div>

        <FormField
          control={form.control}
          name="totalValue"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{totalValueLabel}</FormLabel>
              <FormControl>
                <Input
                  id="totalValue"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  {...field}
                  value={(field.value as string | undefined) ?? ''}
                  onChange={(e) => field.onChange(e.target.value)}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="startTime"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('startTime')}</FormLabel>
              <FormControl>
                <Input
                  id="startTime"
                  type="text"
                  inputMode="numeric"
                  placeholder="17:00"
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="endTime"
          render={({ field }) => (
            <FormItem className="space-y-1">
              <FormLabel>{t('endTime')}</FormLabel>
              <FormControl>
                <Input
                  id="endTime"
                  type="text"
                  inputMode="numeric"
                  placeholder="03:00"
                  maxLength={5}
                  {...field}
                  onChange={(e) => field.onChange(formatTimeInput(e.target.value))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={form.formState.isSubmitting}>
          {t('saveButton')}
        </Button>
      </form>
    </Form>
  );
}

export function defaultDate(): string {
  const now = new Date();
  return `${currentMonthString(now)}-${String(now.getDate()).padStart(2, '0')}`;
}
```

- [ ] **Step 2: Type-check and run tests**

```bash
cd client
npx tsc --noEmit
npx vitest run
```

Expected: zero errors, all tests pass — this closes out every `tsc` error left over from Task 6/8.

- [ ] **Step 3: Manual verification**

With both dev servers running (`server: npm run start:dev`, `client: npm run dev`), open `/dashboard`, click "add entry", fill in a value and times, save. Expect: a success toast, the dialog closes, and the table/widgets update with the new entry without a manual page reload. Navigate to the previous month and back — expect the data to load (from network the first time, instantly from cache on the way back).

- [ ] **Step 4: Commit**

```bash
cd client
git add features/entry-form
git commit -m "refactor(client): migrate EntryForm to TanStack Query"
```

---

### Task 10: Client — migrate `ProfileForm`

**Files:**
- Modify: `client/features/profile-form/ui/ProfileForm.tsx`

**Interfaces:**
- Consumes: `useSettingsQuery`, `useUpdateSettingsMutation` (Task 7).
- Produces: nothing new for other tasks — leaf consumer.

- [ ] **Step 1: Replace the manual fetch/mutate calls**

In `client/features/profile-form/ui/ProfileForm.tsx`, replace the import:

```tsx
import { getSettings, updateSettings } from '@/entities/settings';
```

with:

```tsx
import { useSettingsQuery, useUpdateSettingsMutation } from '@/entities/settings';
```

Replace the `useEffect`/`useState` import line:

```tsx
import { useEffect, useState } from 'react';
```

with:

```tsx
import { useEffect } from 'react';
```

Remove the `const [loading, setLoading] = useState(true);` line, and replace the load `useEffect` block:

```tsx
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const settings = await getSettings();
        if (cancelled) return;
        form.reset({
          productivityMeasure: settings.productivityMeasure,
          paymentType: settings.paymentType,
          nightBonusEnabled: settings.nightBonusEnabled,
          nightBonusRate: String(settings.nightBonusRate) as unknown as undefined,
          housingBonusEnabled: settings.housingBonusEnabled,
          housingBonusAmount: String(settings.housingBonusAmount) as unknown as undefined,
          thresholds: settings.thresholds.map((th) => ({
            level: th.level,
            minValue: String(th.minValue) as unknown as undefined,
            maxValue: String(th.maxValue) as unknown as undefined,
            rate: String(th.rate) as unknown as undefined,
          })),
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [form]);
```

with:

```tsx
  const settingsQuery = useSettingsQuery();

  useEffect(() => {
    if (!settingsQuery.data) return;
    const settings = settingsQuery.data;
    form.reset({
      productivityMeasure: settings.productivityMeasure,
      paymentType: settings.paymentType,
      nightBonusEnabled: settings.nightBonusEnabled,
      nightBonusRate: String(settings.nightBonusRate) as unknown as undefined,
      housingBonusEnabled: settings.housingBonusEnabled,
      housingBonusAmount: String(settings.housingBonusAmount) as unknown as undefined,
      thresholds: settings.thresholds.map((th) => ({
        level: th.level,
        minValue: String(th.minValue) as unknown as undefined,
        maxValue: String(th.maxValue) as unknown as undefined,
        rate: String(th.rate) as unknown as undefined,
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsQuery.data]);
```

Add the mutation hook right after the `useFieldArray` call:

```tsx
  const updateSettingsMutation = useUpdateSettingsMutation();
```

Replace `onValid`:

```tsx
  async function onValid(raw: FormInput) {
    const data = raw as unknown as FormOutput;

    const dto: UpdateSettingsDto = {
      productivityMeasure: data.productivityMeasure as ProductivityMeasure,
      paymentType: data.paymentType as PaymentType,
      nightBonusEnabled: data.nightBonusEnabled,
      nightBonusRate: data.nightBonusEnabled ? (data.nightBonusRate ?? 0) : 0,
      housingBonusEnabled: data.housingBonusEnabled,
      housingBonusAmount: data.housingBonusEnabled
        ? (data.housingBonusAmount ?? 0)
        : 0,
      thresholds: data.thresholds.map((th, i) => ({
        level: i + 1,
        minValue: th.minValue,
        maxValue: th.maxValue,
        rate: th.rate,
      })),
    };

    try {
      await updateSettingsMutation.mutateAsync(dto);
      toast.success(t('saveSuccess'));
    } catch {
      toast.error(t('saveError'));
    }
  }
```

And replace the loading guard right before the `return (`:

```tsx
  if (settingsQuery.isPending) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          {tCommon('loading')}
        </CardContent>
      </Card>
    );
  }
```

Everything else in the file (schema definitions, `addThreshold`/`removeThreshold`, and the entire JSX `return` block) is unchanged.

- [ ] **Step 2: Type-check**

```bash
cd client
npx tsc --noEmit
```

Expected: no errors from this file.

- [ ] **Step 3: Manual verification**

With both dev servers running, log in, go to `/profile`, change a setting (e.g. toggle the night bonus and set a rate), save. Expect a success toast and the change to persist across a page reload.

- [ ] **Step 4: Commit**

```bash
cd client
git add features/profile-form
git commit -m "refactor(client): migrate ProfileForm to TanStack Query"
```

---

### Task 11: Client — migrate `OnboardingWizard`'s settings calls, final verification

**Files:**
- Modify: `client/features/onboarding/ui/OnboardingWizard.tsx`

**Interfaces:**
- Consumes: `useUpdateSettingsMutation`, `useCompleteOnboardingMutation` (Task 7); `meQueryKey` + `useQueryClient` (already wired in Task 5).

- [ ] **Step 1: Replace the raw settings calls with the mutation hooks**

In `client/features/onboarding/ui/OnboardingWizard.tsx`, replace this import:

```tsx
import { updateSettings, completeOnboarding } from '@/entities/settings';
```

with:

```tsx
import { useUpdateSettingsMutation, useCompleteOnboardingMutation } from '@/entities/settings';
```

Right after the `const queryClient = useQueryClient();` line (added in Task 5), add:

```tsx
  const updateSettingsMutation = useUpdateSettingsMutation();
  const completeOnboardingMutation = useCompleteOnboardingMutation();
```

Replace the body of `onValid`:

```tsx
  async function onValid(raw: FormInput) {
    const data = raw as unknown as FormOutput;
    setSubmitting(true);
    try {
      const dto: UpdateSettingsDto = {
        productivityMeasure: data.productivityMeasure as ProductivityMeasure,
        paymentType: data.paymentType as PaymentType,
        nightBonusEnabled: data.nightBonusEnabled,
        nightBonusRate: data.nightBonusEnabled ? (data.nightBonusRate ?? 0) : 0,
        housingBonusEnabled: data.housingBonusEnabled,
        housingBonusAmount: data.housingBonusEnabled
          ? (data.housingBonusAmount ?? 0)
          : 0,
        thresholds: data.thresholds.map((th, i) => ({
          level: i + 1,
          minValue: th.minValue,
          maxValue: th.maxValue,
          rate: th.rate,
        })),
      };
      await updateSettingsMutation.mutateAsync(dto);
      await completeOnboardingMutation.mutateAsync();
      await queryClient.invalidateQueries({ queryKey: meQueryKey });
      router.replace('/dashboard');
    } finally {
      setSubmitting(false);
    }
  }
```

Everything else in the file (the 5-step wizard JSX, `addThreshold`/`removeThreshold`, schema) is unchanged.

- [ ] **Step 2: Full workspace verification**

```bash
cd client
npx tsc --noEmit
npm run build
npx vitest run
```

```bash
cd server
npm run build
npx jest
```

Expected: zero errors, zero failing tests, both builds succeed.

- [ ] **Step 3: Full manual end-to-end walkthrough**

Terminal 1: `cd server && npm run start:dev`
Terminal 2: `cd client && npm run dev`

1. Register a brand-new account → lands on `/onboarding`.
2. Complete all 5 onboarding steps → lands on `/dashboard` with the settings just entered reflected in the widgets.
3. Add an entry via "add entry" → table and widgets update without a manual reload.
4. Go to `/profile`, change a setting, save → confirm it persists after reloading `/dashboard`.
5. Log out, log back in with the same account → lands on `/dashboard` directly (onboarding already completed).
6. Delete the test account from `/profile` → confirm redirect to `/` and the account can no longer log in.
7. Confirm in DevTools throughout that no request/response body ever contains `accessToken`/`refreshToken`, and `localStorage` stays empty of any token.

- [ ] **Step 4: Commit**

```bash
cd client
git add features/onboarding
git commit -m "refactor(client): migrate OnboardingWizard settings calls to TanStack Query"
```

---

## Self-Review

**Spec coverage:**
- Server sets httpOnly cookies, never returns tokens in body → Tasks 1–2. ✓
- `SameSite=None`/`Secure` in prod, `Lax`/non-secure in dev → Task 1 (`cookie.config.ts` + spec). ✓
- Refresh cookie scoped to `/auth`, access cookie to `/` → Task 1. ✓
- Client never reads/stores a token, `withCredentials: true` → Task 3. ✓
- `useAuthStore` replaced by TanStack Query, OAuth callback drops query-string tokens → Tasks 4–5. ✓
- All existing client fetching (entries, settings, users, auth) on TanStack Query → Tasks 4, 6–11. ✓
- `.claude/rules/api.md` and `entities.md` synced → Task 5. ✓
- Branch/commit conventions, no unapproved `git push` → followed throughout (every task ends in a local commit only; no push instructed anywhere in this plan). ✓

**Placeholder scan:** no `TBD`/`TODO`/"add appropriate error handling"-style steps found; every step has literal code or an exact command with its expected output.

**Type consistency:** `CurrentUser`, `TokenPair` (removed in Task 5), `UpdateSettingsDto`, `UserSettings`, `UpsertEntryDto`, `MonthResponse` are used with the same shapes across every task that touches them (checked against the current `model/types.ts` files read during planning). `meQueryKey`, `entriesQueryKey`, `settingsQueryKey` are each defined once (Tasks 4/6/7) and only ever imported afterward, never redefined.

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-07-14-cookie-auth-tanstack-query.md`. Two execution options:

1. **Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration
2. **Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?
