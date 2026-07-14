---
paths: ['server/src/**']
---

# NestJS Module Layout

Reference: HousesCRM's module structure. One module per domain.

## Structure

```
entries/
  dto/
    upsert-entry.dto.ts
  entities/
    daily-entry.entity.ts
  constants/
    entries.routes.ts   ← ENTRIES_ROUTES = { ROOT, BY_ID, ... }, referenced by @Controller()/@Get() etc.
  entries.controller.ts
  entries.module.ts
  entries.service.ts
  entries.service.spec.ts
```

- `dto/` — request/response DTOs (`class-validator` decorated).
- `entities/` — TypeORM entities. A module with a single entity still gets this subfolder for consistency.
- `constants/<module>.routes.ts` — every module has one, holding its route path strings (`ROOT`, `BY_ID`, ...). Controllers reference the constant, never a literal string, in `@Controller()`/`@Get()`/`@Post()`/etc.
- Pure calculation/util files (e.g. `shift-time.util.ts`) stay at the module root next to their `.spec.ts`, they are not entities or DTOs.
- The `auth` module additionally has `auth/guard/` (JwtAuthGuard, JwtRefreshGuard — auth-specific, not `common/`) and `auth/strategies/`.

## Rules

- Controllers are thin: validate via DTOs, delegate to the service, return.
- Business logic and TypeORM queries live in the service.
- A module never imports another module's internals directly — only via the module's exported providers/`imports`.
- No magic strings/numbers for routes or error messages — name them in that module's `constants/` (or `common/constants/` if shared across modules).

## Auth — secure by default

- `JwtAuthGuard` is registered globally (`APP_GUARD` in `app.module.ts`) — every route requires a valid access token unless explicitly marked `@Public()` (from `common/decorators/public.decorator.ts`). Do not add `@UseGuards(JwtAuthGuard)` per-controller — it's redundant now.
- Only mark a route `@Public()` when it genuinely has no user context yet (register, login, refresh, OAuth entry/callback). `refresh` needs both `@Public()` (bypass the global access-token guard) and its own `@UseGuards(JwtRefreshGuard)`.
- Endpoints that accept credentials (login, register) should carry a `@Throttle(...)` override tighter than the global default, to blunt brute-forcing.

## Database schema changes

- Entity changes need a migration: `npm run migration:generate -- src/db/migrations/DescriptiveName` (server must be able to reach the dev DB). Never hand-edit a migration that's already been applied anywhere — add a new one.
- Local dev still auto-syncs from entities (`synchronize` is on whenever `NODE_ENV !== 'production'`); migrations only govern production, which runs them on boot. Still generate and commit the migration for every schema change — that's what a future prod deploy applies.
