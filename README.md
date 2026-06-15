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

OAuth is optional: with empty `GOOGLE_*` / `FACEBOOK_*` values the server still
boots and email/password auth works; the Google/Facebook buttons activate once
you add real credentials.

### Port overrides

If ports 5432 / 4000 / 3000 are already taken on your machine, override the host
ports (the containers keep talking to each other internally regardless):

```bash
DB_HOST_PORT=5433 SERVER_HOST_PORT=4000 CLIENT_HOST_PORT=3001 \
  CLIENT_URL=http://localhost:3001 docker compose up --build
# then open the client at http://localhost:3001
```

`CLIENT_URL` must match the client's host URL so the API's CORS allows it.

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
