---
paths: ['client/shared/api/**', 'client/**/api/**']
---

# Data & API Layer (client)

## Axios instance

- One shared instance in `shared/api/client.ts` (`export const apiClient = axios.create(...)`).
- Interceptors live alongside the client: attach the auth header, handle 401 + refresh-token retry.
- Components/hooks NEVER call `axios` directly — always go through `apiClient`.

## Request functions

- Per-entity request functions live in that entity's `api/` folder (`entities/entry/api/entries.ts`, `entities/settings/api/settings.ts`, `entities/user/api/users.ts`) and call `apiClient`.
- Return typed data (`interface`), never `any`.
- Data fetching in pages/widgets uses plain `useState`/`useEffect` + these request functions (no React Query in this project) — keep the fetch call in a `model/` hook, not inline in JSX.

## Error handling

- 401 → refresh-token flow in the response interceptor; on failure, clear the session.
- User-facing errors → `toast` via **Sonner** (`import { toast } from 'sonner'`). Never `alert`.
- Never swallow errors with an empty `catch {}` — log or toast.

## Forms

- react-hook-form + zod. Per feature: `model/schema.ts` (zod schema).
- Validate with `zodResolver(schema)`; never validate by hand.
