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
      Header.tsx    ← brand, auth state, mobile auth dialog
      DesktopNav.tsx
      MobileNav.tsx ← burger menu (shadcn Sheet)
      NavLinks.tsx
    index.ts
```

## Rules

- Widgets compose features and entities into a cohesive UI block; they contain no standalone business logic
- A widget is justified when the same composed block appears on more than one page or is too large to live inside a view. Whole pages belong in `views/`, not here
- MUST NOT import from `app/`, `views/` or other widgets
- Pass data down via props or read them through entity query hooks
- Export only the top-level component through the slice's `index.ts`
- Import entities and features ONLY through their public `index.ts`
- **No layer-level barrel** — there is no `client/widgets/index.ts`. Import widgets directly: `@/widgets/header`, `@/widgets/footer`
- **Responsive styling belongs in the widget's root component.** `widgets/header` owns both the desktop nav and the mobile `Sheet` burger menu — do not scatter breakpoint classes into whatever page renders the header
- When creating or modifying components in this layer, also follow `.claude/rules/components.md`

## Current widgets

`header`, `footer`, `month-table`, `schedule-table`, `threshold-widget`, `buffer-widget`, `earnings-chart`, `first-steps`.
