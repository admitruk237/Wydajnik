---
paths: ['client/entities/**']
---

# Layer: entities

Business entities — data shapes and their isolated state.

## Structure

Each entity lives in its own slice, e.g.:

```
entities/
  user/
    api/
      users.ts          ← getMe() etc.
      useMeQuery.ts     ← TanStack Query hook
    index.ts             ← public API (re-exports)
  entry/
    model/
      month.ts           ← pure calc helpers (month arithmetic)
      projection.ts       ← pure calc helpers (earnings projection)
    api/
      entries.ts
    index.ts
  settings/
    api/
      settings.ts
    index.ts
```

## Rules

- An entity MUST NOT import from another entity — zero cross-entity coupling
- Entity data comes from the API through TanStack Query hooks in `api/`; there are no client stores
- A type needed by two entities goes to `shared/types`
- Export only what other layers need through the slice's `index.ts` — keep internals private
- Cross-entity coordination belongs in `features/`, not here
- Entity constants/types live in `model/` — never a `config/` segment
