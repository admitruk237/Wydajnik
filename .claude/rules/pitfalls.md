---
paths: ['client/**']
---

# Project-Specific Pitfalls (client)

## React namespace — never `React.*`

Import named exports directly from `'react'` (`useState`, `useEffect`, ...). `import React from 'react'` is forbidden.

## Public API — always through index.ts

Never import internal paths (`model/`, `ui/`, `api/`). Import slices via their `index.ts`:
`import { useAuthStore } from '@/entities/user'` — not `.../model/useAuthStore`.

## Zustand — useShallow for object selectors

A selector returning an object/array creates a new reference each render → infinite re-renders. Use `useShallow` for non-primitive selectors; primitives don't need it.

```ts
import { useShallow } from 'zustand/react/shallow';

const { user, signOut } = useAuthStore(useShallow((s) => ({ user: s.user, signOut: s.signOut })));
const user = useAuthStore((s) => s.user); // primitive-ish single field — no useShallow needed
```

## Zustand — no cross-entity imports

Entities must not import each other. Coordinate in `features/`.

## useEffect anti-pattern

Don't mirror props/store into local state (cascading renders). Derive, or render-phase sync.

## react-hook-form field names

No raw string literals for field names scattered across a file — reference `form.control`'s typed field names.
