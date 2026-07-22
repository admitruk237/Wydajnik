---
paths: ['client/widgets/**']
---

# Layer: widgets

Complex UI blocks composed from features and entities — ready-to-place sections of a page.

## Structure

```
widgets/
  header/
    ui/
      Header.tsx    ← includes the responsive mobile burger (shadcn Sheet)
    index.ts
```

## Rules

- Widgets compose features and entities into a cohesive UI block; they contain no standalone business logic
- A widget is justified when the same composed block appears on more than one page, is too large to live inside a page component directly, **or the route needs client-side state/hooks/an auth guard** (`page.tsx` must stay a thin Server Component — see `.claude/rules/app.md`)
- MUST NOT import from `app/`
- Pass data down via props or read from entity stores — do not create new stores inside widgets
- Export only the top-level component through the slice's `index.ts`
- Import entities and features ONLY through their public `index.ts`
- **No layer-level barrel** — there is no `client/widgets/index.ts`. Import widgets directly: `@/widgets/header`, `@/widgets/footer`
- **Responsive styling belongs in the widget's root component.** `widgets/header/ui/Header.tsx` owns both the desktop nav and the mobile `Sheet` burger menu — do not scatter breakpoint classes into whatever page renders the header
- When creating or modifying components in this layer, also follow `.claude/rules/components.md`

## Current widgets

`header`, `footer`, `month-table`, `threshold-widget`, `buffer-widget`, `earnings-chart`, `landing`, `dashboard`, `profile`, `onboarding`, `auth-callback`, `contact`, `reset-password`.
