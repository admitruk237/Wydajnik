---
paths: ['client/**/*.tsx']
---

# Component Rules

## Server vs Client — Next.js App Router

Every component is a **Server Component by default**. Add `'use client'` only when you need:

- React hooks (`useState`, `useEffect`, `useRef`, etc.)
- Browser APIs (`window`, `document`, etc.)
- Event handlers (`onClick`, `onChange`, etc.)

Never add `'use client'` to a component just because its parent is a client component — Next.js propagates it automatically.

## Export style

Always use `export function`, never `export const` with an arrow. Exception: Next.js file conventions (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`) use `export default function`.

```tsx
// ✅ slice components
export function EntryForm({ initialDate, onSaved }: Props) { ... }

// ✅ Next.js pages/layouts — export default is correct here
export default function DashboardPage() { ... }

// ✅ memo needs a const, but the component inside stays a named function
export const MonthTable = memo(function MonthTable({ days }: Props) { ... });

// ❌ never use arrow components
export const EntryForm = () => {}
```

## Props

Interface is always named `Props`, all fields explicitly typed. A `shared/ui` file with several components names each one `<Component>Props`:

```ts
interface Props {
  value: number;
  onValueChange: (value: number) => void;
}
```

## Clean JSX — zero business logic in components

Components render only. Logic lives elsewhere:

| What                         | Where                                          |
| ---------------------------- | ----------------------------------------------- |
| State, effects, queries      | `model/useSliceName.ts` in the same slice        |
| Data transformations         | `entities/*/model` or `shared/lib/` utils        |
| API calls                    | `api/` in the slice                              |
| Constants                    | `model/constants.ts` or `shared/config/`         |

## Styling — root component owns the look

A component's styling (including any responsive/state-driven variants) is defined once in that component's own file, via Tailwind classes and `cva` variants. Never override its look with one-off classes passed in from a different call site — add a variant instead:

```tsx
// ❌ restyling at the usage site
<Button className="rounded-full px-8 bg-emerald-600">Save</Button>

// ✅ a named variant on the component itself (in Button's own file)
<Button variant="cta">Save</Button>
```

## No inline styles

NEVER use `style={}` in JSX — use Tailwind classes only (exception: a dynamic CSS variable via `var()`).

## shadcn/ui first

Prefer a shadcn component over a hand-rolled one or a native HTML primitive whenever an equivalent exists (`Button`, `Sheet`, `Dialog`, `Select`, ...). Need a new visual style? Add a `cva` variant to the shadcn component itself — don't fork it or restyle inline.

## Accessibility

- Icon-only buttons **must** have `aria-label`
- Use semantic HTML inside Server Components (`<nav>`, `<main>`, `<section>`, `<header>`)
- `Dialog`/`Sheet` must have a title (even if visually hidden via `VisuallyHidden`)

## Size limit

If a component exceeds ~120 lines or contains multiple independent visual blocks — split into sub-components, one file each.
