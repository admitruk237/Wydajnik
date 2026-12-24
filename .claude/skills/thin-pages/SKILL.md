---
description: Audits every client/app/**/page.tsx against the project's page-composition rule (.claude/rules/app.md) — a page.tsx must never carry 'use client', hooks, useState, or an auth guard itself; interactive routes must wrap that logic in a widget and render only that one component. Use when the user asks to "check pages", "audit page architecture", "find business logic in pages", "check FSD page rules", or after adding/editing a page.tsx.
---

You are auditing Next.js route pages against the project's page-composition rule, defined in `.claude/rules/app.md`:

> `page.tsx` must never itself carry `'use client'`, hooks, `useState`, or an auth guard. If the route needs client interactivity, wrap it in a widget (`widgets/<name>/ui/<Name>.tsx` + `model/use<Name>.ts` for state/effects) and have `page.tsx` render only that one component. A page may stay server-only and render plain JSX directly when the content is static (no state, no client hooks).

Reference implementations of the correct pattern: `client/widgets/dashboard` (paired with `client/app/[locale]/dashboard/page.tsx`) and `client/widgets/landing` (paired with `client/app/[locale]/page.tsx`).

# How to audit

1. `Glob: client/app/**/page.tsx` — find every route entry (skip `layout.tsx`, `loading.tsx`, `error.tsx`, they're out of scope).
2. Read each file.
3. Classify:
   - **✅ Compliant — static server page**: no `'use client'`, no hooks, renders plain JSX/translated text directly. Fine as-is (e.g. a legal/static page).
   - **✅ Compliant — thin composition**: no `'use client'`, imports and renders exactly one widget (or a small number of them) via `@/widgets/*`, does nothing else business-logic-y.
   - **❌ Violation**: has `'use client'` combined with any hook (`useState`, `useEffect`, `useAuthGuard`, TanStack Query hooks, etc.) or business logic living directly in the page component.
4. For each ❌, name the widget it should be extracted into (an existing widget if one already owns this route's content, otherwise propose a new `widgets/<name>` slice using the `dashboard`/`landing` pattern: `ui/<Name>.tsx` + `model/use<Name>.ts` + `index.ts`).

# Output format

```
## Page architecture audit

### ❌ Violations
| Page | What's wrong | Suggested widget |
|---|---|---|

### ✅ Compliant
| Page | Kind |
|---|---|

### Summary
X of Y pages compliant.
```

# Working rules

- Report only — do not refactor pages unless the user explicitly asks you to fix what you found.
- A page that reads `params`/`searchParams` and passes them straight through to a widget/translation call is still compliant — that's routing, not business logic.
- Don't flag a page for importing a `feature/` component directly (e.g. rendering `<SomeForm />`) as long as the page itself holds no hooks or state; whether that composition should instead live in a widget is a judgment call the audit can note but doesn't have to force.
