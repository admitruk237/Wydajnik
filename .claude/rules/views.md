---
paths: ['client/views/**']
---

# Layer: views

One slice per route. This is the FSD `pages` layer; it is named `views` because Next.js reserves `pages/` for its own router.

## Structure

```
views/
  dashboard/
    ui/
      Dashboard.tsx         ← composition only
      DashboardDialogs.tsx
    model/
      useDashboard.ts       ← auth guard, queries, page-level state
      useDashboardDialogs.ts
    index.ts
```

## Rules

- `app/**/page.tsx` renders exactly one view
- A view composes widgets, features and entities through their public `index.ts`
- MUST NOT import from `app/` or from another view
- State, effects and the auth guard live in `model/use<View>.ts`
- When creating or modifying components in this layer, also follow `.claude/rules/components.md`

## Current views

`auth-callback`, `contact`, `dashboard`, `landing`, `legal`, `onboarding`, `profile`, `reset-password`.
