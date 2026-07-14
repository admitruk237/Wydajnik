---
paths: ['**']
---

# Git Convention

## Branch naming

Lowercase, hyphen-separated, full words (no abbreviations).
`feature/add-user-profile-page` · `fix/incorrect-date-formatting` ·
`refactor/authentication-module` · `docs/add-installation-instructions` ·
`test/add-auth-integration-tests` · `chore/configure-eslint-rules`

## Commit messages — `<type>(<scope>): <description>`

Types: `feat fix refactor docs test chore`. Scope = area/slice (e.g. `client`, `server`, `entry-form`, `entries`).

- `feat(entry-form): add night-shift toggle`
- `fix(entries): handle midnight-crossing shifts`
- `refactor(client): migrate to FSD layers`
- `docs(server): document module layout`
- `chore: configure eslint boundaries`

Describe WHAT and WHY, not HOW.

## Rules

- NEVER `git commit` or `git push` without explicit user approval.
