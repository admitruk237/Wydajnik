# FSD architecture & AI-workflow rules for Wydajnik

Reference projects: `mega-win` (FSD rules system, styling conventions, Zustand) and `HousesCRM` (NestJS module layout). Scope: Wydajnik only (client + server); HousesCRM itself is a separate future task.

## Goals

- Bring `client/` to Feature-Sliced Design, matching mega-win's layer rules.
- Introduce Zustand for global client state (replacing the auth React Context).
- Add a root-level AI-workflow rules system (`AGENTS.md` + `CLAUDE.md` + `.claude/rules/*.md` + `.claude/doc-mapping.json`) covering both client and server, adapted from mega-win's.
- Bring `server/` module layout closer to HousesCRM's convention (`dto/`, `entities/`, `constants/` subfolders per module; richer `common/`).
- Make the header responsive with a shadcn `Sheet`-based burger menu on mobile.
- Enforce: styling lives in the slice's root component (create `cva` variants instead of styling at call sites), shadcn is the default UI primitive source.

## Git workflow

- `develop` branched from `main`.
- `refactor/fsd-architecture-and-rules` branched from `develop` — all work happens here.
- At the end: a review pass runs on the Fable model; findings are fixed by Sonnet before handing back for merge.

## Rules system (root)

- `AGENTS.md` (<200 lines) + `CLAUDE.md` (`@AGENTS.md`).
- `.claude/rules/`: `app.md`, `widgets.md`, `features.md`, `entities.md`, `shared.md`, `components.md`, `api.md` (client); `nest-module.md`, `nest-common.md` (server); `naming.md`, `code-quality.md`, `testing.md`, `pitfalls.md`, `git.md` (shared).
- `.claude/doc-mapping.json` maps `client/**` and `server/**` path patterns to their rules files.
- No TanStack Query section (not used in this project) — API layer rules describe the existing axios + interceptor + react-hook-form/zod pattern instead.

## Client FSD layer mapping

Layers live directly under `client/` (no `src/` wrapper, matching current convention): `app/`, `entities/`, `features/`, `shared/`, `widgets/`.

| Current | New |
|---|---|
| `components/ui/*` | `shared/ui/*` |
| `components/count-up.tsx`, `components/background-layout.tsx` | `shared/ui/*` |
| `lib/utils.ts`, `lib/format.ts` | `shared/lib/*` |
| `lib/api/client.ts` | `shared/api/client.ts` |
| `components/theme-provider.tsx` | `app/providers.tsx` |
| `components/theme-toggle.tsx` | `features/theme-switch/` |
| `components/language-switcher.tsx` | `features/language-switch/` |
| `lib/auth/auth-context.tsx` (React Context) | `entities/user/model/useAuthStore.ts` (Zustand) |
| `lib/api/users.ts`, `CurrentUser` type | `entities/user/` |
| `lib/api/entries.ts`, `lib/month.ts`, `lib/projection.ts`, `DailyEntryRow`/`MonthResponse` types | `entities/entry/` |
| `lib/api/settings.ts`, `UserSettings`/`ThresholdDef` types | `entities/settings/` |
| `components/entry-form.tsx`, entry-related bits of `lib/validation.ts` | `features/entry-form/` |
| `components/onboarding-wizard.tsx` | `features/onboarding/` |
| `components/profile-form.tsx` | `features/profile-form/` |
| `components/delete-account-dialog.tsx` | `features/delete-account/` |
| `components/oauth-buttons.tsx` + login/register forms in `app/[locale]/page.tsx` | `features/auth-login/` |
| `components/header.tsx` (`Header`) | `widgets/header/` — gains responsive burger (shadcn `Sheet`) |
| `components/header.tsx` (`Footer`) | `widgets/footer/` |
| `components/month-table.tsx` + `components/totals-row.tsx` | `widgets/month-table/` |
| `components/threshold-widget.tsx` | `widgets/threshold-widget/` |
| `components/buffer-widget.tsx` | `widgets/buffer-widget/` |
| `components/earnings-chart.tsx` | `widgets/earnings-chart/` |
| `app/[locale]/**/page.tsx` | stay, become thin compositions of widgets/features |

Each slice exposes a public `index.ts`; no layer-level barrels (`@/widgets/header`, never `@/widgets`).

## Styling rule

- Styling (including responsive variants) is defined once, in the slice's root component file, via Tailwind classes and `cva` variants — never re-styled ad hoc at each usage site.
- No `style={{}}` (except a dynamic CSS variable via `var()`).
- No hardcoded hex/rgb/hsl/oklch — semantic Tailwind/OKLCH tokens only.
- shadcn is the default source for any new UI primitive.

## Responsive header

- Desktop: current horizontal nav, unchanged.
- Mobile (`< md`): logo + burger icon (`lucide-react`, `aria-label`) opening a shadcn `Sheet` with the same nav stacked vertically.
- All breakpoint logic lives inside `widgets/header/ui/Header.tsx`.

## Server

- Keep existing domain modules (auth, entries, settings, users, calculation, common) — no business-logic changes.
- Each module gains `dto/`, `entities/`, `constants/` subfolders where applicable (matching HousesCRM).
- `common/` gains `{filters, enums, types, decorators, config}` structure.

## Out of scope

- HousesCRM itself (separate future task).
- Introducing TanStack Query or React Query (not requested, not currently used).
- Any behavior/business-logic change — this is a structural + rules refactor only.
