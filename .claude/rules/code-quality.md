---
paths: ['client/**', 'server/src/**']
---

# Code Quality (enforced)

## TypeScript

- NEVER `any` or `as any`. Type everything explicitly.
- Props/DTOs MUST use `interface`. Elsewhere pick by situation: `interface` for object/data structures, `type` for unions/intersections/aliases.
- Type-only imports: `import type { X } from '...'` when a statement imports only types.

## Styling (client)

- NEVER inline `style={{}}` (exception: a dynamic CSS variable via `var()`).
- NEVER `!important` in CSS — raise specificity instead.
- NEVER hardcode hex/rgb/hsl/oklch — use semantic tokens.
- No magic numbers/strings. App-wide values → `shared/config/*`; slice-local values → that slice's `model/constants.ts`.

## Comments

- No comments in code. Make the code explain itself; the reason for a change goes in the commit message.

## Dead code

- No unused imports, variables, functions, types.
- No unreachable branches.

## DRY

- Extract a shared helper/constant when a pattern repeats ≥ 3 times. Do not abstract earlier (YAGNI).

## State (client)

- No `useEffect` mirroring props/store into local state (cascading renders) — derive or render-phase sync.

## Architecture

- FSD layer imports go downward only; entities never import entities; import slices via their public `index.ts`.
- NestJS: controllers stay thin, business logic lives in services.

## Components/hooks (client)

- Regular function declarations only (`export function`) — never arrow for components/hooks.
