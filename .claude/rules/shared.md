---
paths: ['client/shared/**']
---

# Layer: shared

Generic, reusable building blocks with zero domain knowledge.

## Structure

- `ui/` — shadcn/ui components (Button, Input, ...) plus fully domain-agnostic helpers (form fields `text-field.tsx`, `number-field.tsx`, `choice-field.tsx`, `time-range-fields.tsx`; `background-layout.tsx`)
- `lib/cn.ts` — `cn()` helper (clsx + tailwind-merge), `format.ts` — generic number/date formatting
- `api/client.ts` — the one axios instance + its interceptors (refresh-cookie retry)
- `i18n/` — next-intl routing, navigation, request config, `activateLocale`
- `types/` — types used by more than one entity (`PaymentType`, `Threshold`)
- `config/` — app-wide constants (the ONLY place for global constants; slice-local constants live in that slice's `model/constants.ts`)

## Rules

- Components here MUST be **domain-agnostic** — no business logic, no entity imports
- NEVER import from `entities/`, `features/`, `widgets/`, `views/` or `app/` here
- Add shadcn components via CLI — they land here automatically: `npx shadcn@latest add [component-name]`
- All imports within the app use the alias `@/shared/...` — never relative `../../..`
- `cn()` is the only way to merge class names — import from `@/shared/lib/cn`
- When creating or modifying components in this layer, also follow `.claude/rules/components.md`
