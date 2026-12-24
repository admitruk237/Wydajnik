# Wydajnik

Monorepo: `client/` (Next.js, Feature-Sliced Design) + `server/` (NestJS). Rules below are the short version — detailed per-layer/per-module rules live in `.claude/rules/`.

---

# Rules & Documentation Synchronization

- We use a documentation mapping in `.claude/doc-mapping.json`.
- BEFORE analyzing or modifying code, look up the target path in `.claude/doc-mapping.json` to find its corresponding rules file in `.claude/rules/`.
- You MUST open and read the matched rules file to ensure you follow project-specific conventions.
- Keep this file under 200 lines. If it gets close to or exceeds 200 lines, refactor/shorten it.

---

# Communication Rules

- Відповідай українською мовою.
- Код пиши англійською.
- Пояснюй коротко і по суті.
- Якщо задача складна — СПОЧАТКУ склади план, потім код.
- Якщо є сумніви — уточнюй, не вигадуй.
- Якщо я прошу код → давай код без пояснень.
- Якщо я прошу пояснення → будь лаконічним.

---

# Client Architecture (FSD)

- Follow Feature-Sliced Design STRICTLY. Layers live directly under `client/` (no `src/` wrapper):
  - `app` → Next.js App Router: routing, root layout, global providers, global styles
  - `views` → one slice per route: page composition, auth guard, page-level state (the FSD `pages` layer; named `views` because Next.js reserves `pages/`)
  - `widgets` → complex UI blocks composed from features/entities (e.g. header, month-table)
  - `features` → interactive features with business logic (e.g. entry-form, onboarding)
  - `entities` → business entities: types, pure calculations, TanStack Query hooks (user, entry, settings, contract-settings, schedule)
  - `shared` → generic UI (shadcn primitives, form fields), utils, API client, i18n — zero domain knowledge
- Imports go downward only: `app → views → widgets → features → entities → shared`.
- Views and widgets MUST NOT import from their own layer. Entities MUST NOT import from other entities. Coordinate cross-entity logic in `features/`.
- Business logic MUST NOT live inside UI components — move it to `model/` hooks.
- Every slice exposes a public `index.ts`. Never import internal paths (`widgets/header/ui/Header`) — always the slice barrel (`@/widgets/header`).
- **No layer-level barrels** — there is no `@/widgets/index.ts`. Import slices directly.
- See `.claude/rules/{app,views,widgets,features,entities,shared,components,api}.md`.

---

# Client State

- Server state lives in **TanStack Query** (`entities/*/api`). There is no global client store.
- Local/ephemeral UI state stays as component `useState`.
- Do NOT use `useEffect` to mirror props/store into local state (cascading renders).

---

# Styling & UI/UX

- Use Tailwind CSS ONLY. No inline `style={{}}` (exception: a dynamic CSS variable via `var()`).
- Colors via semantic Tailwind/OKLCH classes (`bg-primary`, `text-foreground`) — never raw hex/rgb/hsl/oklch in components.
- **Styling lives in the slice's root component.** If a component needs a different look in different places, add a `cva` variant to that same root component — do NOT restyle it ad hoc at each call site with one-off `className` overrides.
- shadcn/ui is the default source for any new UI primitive — prefer it over hand-rolled or native HTML elements.
- Respect the user's manual styling tweaks — never silently revert them.

---

# Server Architecture (NestJS)

- One module per domain (`auth`, `entries`, `settings`, `users`, `calculation`, ...), each split into `controller/`, `services/`, `repository/`, `dto/`, `entities/`, `constants/`, `types/`, `utils/` where it has content for them.
- `common/` holds cross-module code: `config/`, `constants/`, `decorators/`, `dto/`, `filters/`, `guards/`, `mailer/`, `middleware/`, `transformers/`, `utils/`.
- Controllers stay thin — delegate to services. Services hold business logic.
- See `.claude/rules/nest-module.md` and `.claude/rules/nest-common.md`.

---

# Strict TypeScript Rules

- NEVER use `any`. ALWAYS explicitly type everything.
- Component/DTO props MUST use `interface`; elsewhere choose by situation: `interface` for object/data shapes, `type` for unions/intersections/aliases.
- All React component props are typed and named `Props`.

---

# Components & Naming

- No comments in code: name the variable, extract the function, pick the type instead.
- **Regular function declarations ONLY** for React components and hooks (`export function Component()` / `export function useThing()`). No arrow-function components/hooks.
- No `export default` except Next.js file conventions (page/layout/loading/error).
- See `.claude/rules/naming.md` for the full naming table (folders, hooks, constants, handlers).

---

# Tooling

- **Prettier**: single quotes, semi, trailingComma es5 (client already configured via `.prettierrc`/eslint).
- Client tests: Vitest + Testing Library. Server tests: Jest. See `.claude/rules/testing.md`.

---

# Git Strategy

- Commit messages follow Conventional Commits: `type(scope): description`.
- Branch naming: `type/kebab-words` — valid prefixes: `feature/`, `fix/`, `refactor/`, `docs/`, `test/`, `chore/`.
- See `.claude/rules/git.md`.
