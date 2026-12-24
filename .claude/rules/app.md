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
- `[locale]/**/page.tsx` — route entries; each one is a thin wrapper over one `views` slice

## Rules

- All components here are **Server Components by default**
- Add `'use client'` only when hooks, events, or browser APIs are needed
- Providers that require `'use client'` go in `providers.tsx`, not directly in `layout.tsx`
- Locale pages call `activateLocale(params)` from `@/shared/i18n/activateLocale` first
- Do NOT put business logic here — delegate to `views/`
- **`page.tsx` must never itself carry `'use client'`, hooks, `useState`, or an auth guard.** If the route needs client interactivity, put it in a view (`views/<name>/ui/<Name>.tsx` + `model/use<Name>.ts` for state/effects) and have `page.tsx` render only that one component — see `views/dashboard` and `views/landing` for the pattern. Static pages are views too (`views/legal`)
- When creating or modifying components in this layer, also follow `.claude/rules/components.md`
