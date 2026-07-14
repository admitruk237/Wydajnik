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
  constants/            (only if the module has route paths, magic strings, etc. worth naming)
  entries.controller.ts
  entries.module.ts
  entries.service.ts
  entries.service.spec.ts
```

- `dto/` — request/response DTOs (`class-validator` decorated).
- `entities/` — TypeORM entities. A module with a single entity still gets this subfolder for consistency.
- `constants/` — route strings, magic values specific to this module. Skip this folder if the module has nothing to put in it — don't create an empty one.
- Pure calculation/util files (e.g. `shift-time.util.ts`) stay at the module root next to their `.spec.ts`, they are not entities or DTOs.

## Rules

- Controllers are thin: validate via DTOs, delegate to the service, return.
- Business logic and TypeORM queries live in the service.
- A module never imports another module's internals directly — only via the module's exported providers/`imports`.
- No magic strings/numbers for routes or error messages — name them in that module's `constants/` (or `common/constants/` if shared across modules).
