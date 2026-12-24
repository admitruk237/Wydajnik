---
paths: ['client/**', 'server/src/**']
---

# Naming Conventions

## Core principle

Names must reflect **what happens in this domain**, not what pattern was used to write the code. A reader should understand the business domain from the name alone.

## Client (React/Next.js)

| Category                     | Convention          | Example                             |
| ----------------------------- | -------------------- | ------------------------------------ |
| Folders                       | kebab-case           | `entry-form/`, `month-table/`        |
| Components                    | PascalCase            | `EntryForm`, `MonthTable`            |
| Hooks                          | `useSomething`        | `useEntryForm`, `useMonthTable`      |
| Constants                       | UPPER_SNAKE_CASE      | `MAX_ENTRY_HOURS`                    |
| Boolean props/state             | positive form         | `canSubmit`, `isVisible`             |
| DOM/library event handlers      | `handle*`             | `handleSubmit`, `handleKeyDown`      |
| Business callbacks (props)      | `on*`                 | `onEntrySaved`, `onMonthChange`      |

- **Component files** → PascalCase matching the export: `Header.tsx`.
- **All other files** → lowerCamelCase or kebab-case matching the project's existing convention in that folder.
- **Exception** — `shared/ui/` shadcn primitives keep shadcn's own kebab-case file names; they are CLI-managed (`npx shadcn add`), so don't rename them.

## Server (NestJS)

| Category    | Convention                     | Example                          |
| ----------- | -------------------------------| ---------------------------------|
| Modules     | `<domain>.module.ts`            | `entries.module.ts`              |
| Services    | `<domain>.service.ts`            | `entries.service.ts`             |
| Controllers | `<domain>.controller.ts`         | `entries.controller.ts`          |
| DTOs        | `<action>-<domain>.{body,query,param,response}.ts` | `upsert-entry.body.ts` |
| Entities    | `<domain>.entity.ts`              | `daily-entry.entity.ts`          |
| Constants   | `<domain>.constants.ts`, `<domain>.routes.ts` | `entries.routes.ts`  |
| Repositories | `<domain>.repository.ts`       | `entries.repository.ts`          |
| Utils       | `<what-it-does>.util.ts`         | `shift-time.util.ts`             |

## Anti-patterns — never use these

```ts
// ❌ Generic handlers
handleChange        → handleEmailChange / handleNameChange
handleClick         → handleFormSubmit / handleItemSelect

// ❌ Vague state
isLoading           → isFetchingUser / isSubmittingForm
data                → userData / monthData / settingsData

// ❌ Negative boolean flags
isDisabled          → canSubmit / isEditable
```
