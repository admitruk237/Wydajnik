# Warehouse Productivity & Salary Calculator

Full-stack app for warehouse workers to track daily productivity and estimate
pay based on configurable productivity thresholds.

- `server/` — NestJS + TypeORM + PostgreSQL API (JWT + Google/Facebook OAuth)
- `client/` — Next.js app (see client plan)

## Quick start (Docker)

1. `cp server/.env.example server/.env` and fill in secrets (JWT, OAuth keys).
2. `cp client/.env.example client/.env` (after client is built).
3. `docker compose up --build`
4. API: http://localhost:4000 — Client: http://localhost:3000

## Local dev (server only)

```bash
cd server
cp .env.example .env
npm install
npm run start:dev   # needs a local Postgres matching .env
npm test            # unit tests
```

## Environment variables

See `server/.env.example` for the full list (DB, JWT secrets, Google/Facebook
OAuth credentials). Never commit real `.env` files.
