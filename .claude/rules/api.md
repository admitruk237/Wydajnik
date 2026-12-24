---
paths: ['client/shared/api/**', 'client/**/api/**']
---

# Data & API Layer (client)

## Axios instance

- One shared instance in `shared/api/client.ts` (`export const apiClient = axios.create(...)`), configured with `withCredentials: true` so the httpOnly auth cookies are sent automatically — no client code ever reads or stores a token.
- Interceptors live alongside the client: the response interceptor handles 401 + refresh-cookie retry (`POST /auth/refresh`, cookie sent automatically, then retries the original request).
- Components/hooks NEVER call `axios` directly — always go through `apiClient`.

## Request functions

- Per-entity request functions live in that entity's `api/` folder (`entities/entry/api/entries.ts`, `entities/settings/api/settings.ts`, `entities/user/api/users.ts`) and call `apiClient`. They are internal implementation details — call them only from that same file's TanStack Query hooks, never directly from components.
- Return typed data (`interface`), never `any`.

## TanStack Query

- All data fetching goes through TanStack Query — no manual `useState`/`useEffect` fetching.
- Query/mutation hooks live in `entities/*/api/` for entity-owned data (`useMeQuery`, `useMonthQuery`, `useSettingsQuery`), or in `features/*/model/` when a mutation coordinates multiple entities (`useLoginMutation`, `useRegisterMutation`).
- Query keys are a flat array exported as a named constant/function next to the query they belong to (e.g. `export const meQueryKey = ['me'] as const;`), and reused for cache invalidation elsewhere — never a duplicated string literal.
- `QueryClientProvider` is set up once in `app/providers.tsx`.

## Error handling

- 401 → refresh-cookie flow in the response interceptor; on failure, the failing query/mutation surfaces normally (`isError`) and consumers redirect to `/`.
- User-facing errors → `toast` via **Sonner** (`import { toast } from 'sonner'`). Never `alert`.
- Never swallow errors with an empty `catch {}` — log or toast.

## Forms

- react-hook-form + zod. Per feature: `model/schema.ts` (zod schema).
- Validate with `zodResolver(schema)`; never validate by hand.
