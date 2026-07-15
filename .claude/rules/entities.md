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
    model/
      useAuthStore.ts   ← Zustand store
    api/
      users.ts          ← getMe() etc.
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
- An entity owns its Zustand store; no other layer writes directly to it except via the store's actions
- Use `persist` middleware only when state must survive a page reload without a refetch — most entities here re-hydrate from the API via a TanStack Query hook instead (see `entities/user/api/useMeQuery.ts`)
- Export only what other layers need through the slice's `index.ts` — keep internals private
- Cross-entity coordination belongs in `features/`, not here
- Entity constants/types live in `model/` — never a `config/` segment
- Object selectors use `useShallow`; primitive selectors don't need it (see `pitfalls.md`)
