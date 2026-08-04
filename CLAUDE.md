# support-desk

Small full-stack app for browsing support tickets: a Node/Express API serves ticket data and a React/Vite frontend lists it. Week 2 — ticket data is now backed by Postgres.

## Stack

- **Web**: React 19 + Vite 8 (`web/`), with `react-router` for client-side routing
- **API**: Node + Express 4, ESM (`server/`), with `helmet` for security headers
- **Data**: Postgres via `pg`, migrated with `node-pg-migrate` (`server/migrations/`), accessed through `server/src/repositories/`. Connection string comes from `DATABASE_URL` (see `server/.env.example`). The old in-memory array (`server/src/data/tickets.js`) is no longer wired up.

## Commands

**Server** (`cd server`)
- `npm start` — run the API on `http://localhost:4000`
- `npm run dev` — same, with `--watch`
- `npm run migrate:up` / `npm run migrate:down` — apply/roll back Postgres migrations
- `npm run seed` — reset and reseed dev data (truncates `users`/`tickets`)

**Web** (`cd web`)
- `npm run dev` — start Vite dev server
- `npm run build` — production build
- `npm run preview` — preview the build
- `npm run lint` — eslint

**Smoke tests** (server and Postgres must be running via `npm start`/`npm run dev`; DB seeded via `npm run seed`)

Automated (run from `server/`; plain Node scripts, no test framework — manual/dev-invoked only, not wired into CI/CD):
- `npm run boot` — loads the full module graph and builds the Express app without starting a listener or touching the database; catches bad imports/missing exports in under a second. Cheap sanity check to run before `smoke`/`smoke:auth`, especially after touching imports.
- `npm run smoke:auth` — exercises register -> me -> login (plus 401 negative cases) against a fresh throwaway user; does not require a freshly seeded DB.
- `npm run smoke` — exercises health/ready, then logs in as the seeded `alice@example.com` account and exercises tickets list/count/get-by-id, including a regression check that `GET /tickets` without a token returns 401 (not 500). Requires `npm run seed` to have been run.
- `npm run smoke:local` — optional convenience wrapper (`npm run seed && npm run smoke`) for local dev only. It inherits `seed`'s destructive truncate of `users`/`tickets`, so only point it at a local DB — never a shared/staging target. Not a substitute for `boot` or `smoke:auth`.
- Both `smoke`/`smoke:auth` print PASS/FAIL per check plus a final summary line, and exit non-zero if any check fails. Override the target host with `SMOKE_BASE_URL` (default `http://localhost:4000`).

Manual curl reference (tickets require `Authorization: Bearer <token>`; errors are shaped `{"error":{"code":"...","message":"..."}}`):
```
curl -s http://localhost:4000/api/health         # expect {"status":"ok"}
curl -s http://localhost:4000/api/ready          # expect {"status":"ready","tickets":<count>}

TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"alice@example.com","password":"password123"}' | jq -r .token)

curl -s http://localhost:4000/api/tickets -H "Authorization: Bearer $TOKEN"        # expect JSON array
curl -s http://localhost:4000/api/tickets/count -H "Authorization: Bearer $TOKEN"  # expect {"count":<open ticket count>}
curl -s http://localhost:4000/api/tickets                                          # expect 401 with no token
```

## Code conventions

- Every API route returns JSON.
- Errors are returned as `{ "error": { "code": "...", "message": "..." } }` with the correct HTTP status code (400/404/500 etc.) — never a 200 with an error payload.
- The client calls the API via relative `/api/...` paths (proxied to the API in dev via `vite.config.js`), never a hardcoded host.
- The client's fetch helper (`web/src/lib/api.js`) throws on a non-`ok` response — callers always get either resolved data or a thrown error, never a silently-successful error body.

## Directory norms

- API routes: `server/src/routes/`
- Service layer (business logic, no Express/SQL specifics): `server/src/services/`
- Data access (SQL, Postgres-specific): `server/src/repositories/`
- Postgres migrations: `server/migrations/` (run via `node-pg-migrate`)
- DB connection pool: `server/src/db.js`
- Error types/middleware: `server/src/errors/`, `server/src/middleware/`
- Client pages: `web/src/pages/`
- Client presentational components: `web/src/components/`
- Client API calls: `web/src/lib/`
- Client routes are defined in `web/src/App.jsx` (wrapped in `BrowserRouter`); each route's screen is a component in `web/src/pages/`

## Do not

- Auth is JWT-based (`server/src/auth/`, `server/src/middleware/requireAuth.js`) — don't introduce a second auth mechanism (sessions, cookies, OAuth) without discussion.
- No unapproved dependencies — additions must be explicit and minimal (currently: `express`, `cors`, `helmet`, `pg`, `node-pg-migrate`, `dotenv` on the API; `react`, `react-dom`, `react-router` on the web).
- Never commit `node_modules/` or secrets (`.env`, API keys) — already enforced by `.gitignore`.
