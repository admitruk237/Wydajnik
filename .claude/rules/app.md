---
paths: ['client/app/**']
---

# Layer: app

Next.js App Router root. Contains routing, global layout, and global styles only.

## Structure

- `[locale]/layout.tsx` — locale-scoped layout (next-intl provider, `<Header/>`/`<Footer/>`)
- `layout.tsx` — root `<html>`/`<body>`, fonts
- `providers.tsx` — client providers that need `'use client'` (theme provider, etc.), imported into layout
- `globals.css` — Tailwind imports, CSS variables, OKLCH design tokens
- `[locale]/**/page.tsx` — route entries; each one is a thin composition of `widgets`/`features`

## Rules

- All components here are **Server Components by default**
- Add `'use client'` only when hooks, events, or browser APIs are needed
- Providers that require `'use client'` go in `providers.tsx`, not directly in `layout.tsx`
- Do NOT put business logic here — delegate to `widgets/`/`features/`
- **`page.tsx` must never itself carry `'use client'`, hooks, `useState`, or an auth guard.** If the route needs client interactivity, wrap it in a widget (`widgets/<name>/ui/<Name>.tsx` + `model/use<Name>.ts` for state/effects) and have `page.tsx` render only that one component — see `widgets/dashboard` and `widgets/landing` for the pattern. A page may stay server-only and render plain JSX directly when the content is static (no state, no client hooks), e.g. `[locale]/privacy/page.tsx`
- When creating or modifying components in this layer, also follow `.claude/rules/components.md`
