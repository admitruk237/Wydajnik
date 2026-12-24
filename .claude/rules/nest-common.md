---
paths: ['server/src/common/**']
---

# NestJS `common/`

Cross-module code that isn't specific to any one domain.

## Structure

```
common/
  config/        ← factory functions for CORS, cookies, validation pipe, JWT secrets/TTL, mail
  constants/     ← app-wide constant values used by more than one module (public-route marker key, DB error codes, ...)
  decorators/    ← @CurrentUser(), @Public(), etc.
  filters/       ← global exception filters (DB constraint violations, TypeORM not-found)
  dto/           ← request params and queries used by several modules (uuid id, month)
  guards/        ← guards with no owning domain (client IP throttler)
  mailer/        ← mail transport module
  middleware/    ← response cache headers
  transformers/  ← TypeORM column transformers
  utils/         ← pure helpers
  testing/       ← typed mocks for specs
```

- **Auth-specific guards live in `auth/guards/`, not here.** `JwtAuthGuard`/`JwtRefreshGuard` belong to the auth module, not `common/` — `common/` is for code with no single owning domain.
- Only create a subfolder once it has real content to hold — don't add empty scaffolding (no `enums/` yet — add it the day something needs one).

## Rules

- A `common/config/*.ts` file exports a factory function (e.g. `export function corsConfig(configService: ConfigService) { ... }`), consumed from `main.ts` or a module's `useFactory` — this is a structural extraction, not a behavior change. Anything reading a required secret (JWT, DB) must throw at startup if missing — never fall back to an insecure default.
- `common/filters/*.ts` implement `ExceptionFilter`, registered globally via `APP_FILTER` in `app.module.ts` — never per-controller.
- Nothing in `common/` may import from a domain module (`entries/`, `users/`, ...) — dependencies point one way, domain modules depend on `common/`, never the reverse.
