---
paths: ['client/features/**']
---

# Layer: features

Interactive features — user actions that involve business logic and may coordinate multiple entities.

## Structure

Each feature lives in its own slice:

```
features/
  entry-form/
    ui/          ← React components for this feature
    model/       ← hooks, local state, side-effects, schema.ts (zod), constants.ts
    index.ts     ← public API
```

> **Constants and validation schemas live in `model/`.** UI labels, default state values, `zod` schemas — put them in `model/constants.ts` / `model/schema.ts`, NOT in a `config/` segment. App-wide constants belong in `shared/config`.

## Rules

- This is the correct place to **coordinate between entities** (e.g. reading `user` from `entities/user`, writing a new entry via `entities/entry`)
- Import entities ONLY through their public `index.ts` — never reach into an entity's internal files
- Import other features ONLY through their public `index.ts`
- Features MUST NOT import from `widgets/`, `views/` or `app/`
- Keep UI components in `ui/`, business logic in `model/` — no logic inside JSX
- Each feature exposes a single public API via `index.ts`
- When creating or modifying components in this layer, also follow `.claude/rules/components.md`

## Current features

`auth-login`, `contact-form`, `delete-account`, `entry-form`, `install-app`, `language-switch`, `leave-days`, `onboarding`, `pay-settings` (settings fields and schemas shared by onboarding and profile), `profile-form`, `schedule-editor`, `summary-entry`, `theme-switch`.
