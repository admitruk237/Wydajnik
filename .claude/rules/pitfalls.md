---
paths: ['client/**']
---

# Project-Specific Pitfalls (client)

## React namespace — never `React.*`

Import named exports directly from `'react'` (`useState`, `useEffect`, ...). `import React from 'react'` is forbidden.

## Public API — always through index.ts

Never import internal paths (`model/`, `ui/`, `api/`). Import slices via their `index.ts`:
`import { useMeQuery } from '@/entities/user'` — not `.../api/useMeQuery`.

## useEffect anti-pattern

Don't mirror props/store into local state (cascading renders). Derive, or render-phase sync.

## react-hook-form field names

No raw string literals for field names scattered across a file — reference `form.control`'s typed field names.
