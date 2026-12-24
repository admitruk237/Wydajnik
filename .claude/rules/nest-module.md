---
paths: ['server/src/**']
---

# NestJS Module Layout

One module per domain.

## Structure

```
entries/
  controller/entries.controller.ts
  services/entries.service.ts          ← one service per responsibility
  repository/entries.repository.ts     ← TypeORM queries, when they are more than a find by id
  dto/request/body/upsert-entry.body.ts
  dto/request/{query,param}/...
  dto/response/month.response.ts
  dto/index.ts
  entities/daily-entry.entity.ts
  constants/entries.routes.ts          ← ENTRIES_ROUTES, referenced by @Controller()/@Get()
  types/entries.types.ts
  utils/shift-time.util.ts             ← pure functions
  entries.module.ts
```

- Create a subfolder only when it has content.
- Specs sit next to the unit they test.
- `auth` additionally has `guards/`, `strategies/`, `filters/` and `templates/`.

## Rules

- Controllers are thin: validate via DTOs, delegate to the service, return.
- Business logic lives in services, TypeORM queries in the service or the module's repository.
- A module never imports another module's internals directly — only via the module's exported providers/`imports`.
- No magic strings/numbers for routes or error messages — name them in that module's `constants/` (or `common/constants/` if shared across modules).

## Auth — secure by default

- `JwtAuthGuard` is registered globally (`APP_GUARD` in `app.module.ts`) — every route requires a valid access token unless explicitly marked `@Public()` (from `common/decorators/public.decorator.ts`). Do not add `@UseGuards(JwtAuthGuard)` per-controller — it's redundant now.
- Only mark a route `@Public()` when it genuinely has no user context yet (register, login, refresh, OAuth entry/callback). `refresh` needs both `@Public()` (bypass the global access-token guard) and its own `@UseGuards(JwtRefreshGuard)`.
- Endpoints that accept credentials (login, register) should carry a `@Throttle(...)` override tighter than the global default, to blunt brute-forcing.

## Database schema changes

- Entity changes need a migration: `npm run migration:generate -- src/db/migrations/DescriptiveName` (server must be able to reach the dev DB). Never hand-edit a migration that's already been applied anywhere — add a new one.
- Local dev still auto-syncs from entities (`synchronize` is on only when `NODE_ENV` is `development`); migrations only govern production, which runs them on boot. Still generate and commit the migration for every schema change — that's what a future prod deploy applies.
