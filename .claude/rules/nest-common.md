---
paths: ['server/src/common/**']
---

# NestJS `common/`

Cross-module code that isn't specific to any one domain.

## Structure

```
common/
  config/        ← factory functions for CORS, validation pipe, etc. (extracted from main.ts)
  constants/     ← app-wide constant values used by more than one module
  decorators/    ← @CurrentUser(), etc.
  enums/         ← shared enums (sort order, ...)
  filters/       ← exception filters
  guards/        ← JwtAuthGuard, JwtRefreshGuard
  types/         ← shared type-only definitions
```

## Rules

- Only create a subfolder once it has real content to hold — don't add empty scaffolding.
- A `common/config/*.ts` file exports a factory function (e.g. `export function corsConfig(configService: ConfigService) { ... }`), consumed from `main.ts` — this is a structural extraction, not a behavior change.
- Nothing in `common/` may import from a domain module (`entries/`, `users/`, ...) — dependencies point one way, domain modules depend on `common/`, never the reverse.
