---
paths: ['client/**/*.test.ts', 'client/**/*.test.tsx', 'server/src/**/*.spec.ts']
---

# Testing

## Client — Vitest + Testing Library

| Layer               | Test target             | Skip                    |
| -------------------- | ------------------------ | ------------------------ |
| `shared/lib`          | Pure functions            | shadcn wrappers          |
| `entities/*/model`     | Pure calc helpers | state shape |
| `features/*/model`      | Hooks via `renderHook`   | internal state details   |
| `widgets`               | Integration smoke tests  | CSS, exact text           |

Do NOT test `shared/ui`, `app/` layout, or `index.ts` barrels.

- One `describe` per file, one `it` per behaviour.
- Mock at the module boundary (`vi.mock('@/shared/api/client')`) — never mock internal helpers.
- Partial mocks go through `mockOf` from `@/testing/mockOf` — never `as any`.
- Co-locate `*.test.ts(x)` next to the unit.

## Server — Jest

- Co-locate `*.spec.ts` next to the service/util it tests (existing convention: `entries.service.spec.ts`, `shift-time.util.spec.ts`).
- Test services and pure utils; mock TypeORM repositories at the module boundary.
- One `describe` per file, one `it` per behaviour.
