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

**Smoke tests** (server and Postgres must be running, DB seeded via `npm run seed`)
```
curl -s http://localhost:4000/api/health         # expect {"status":"ok"}
curl -s http://localhost:4000/api/ready          # expect {"status":"ready","tickets":<count>}
curl -s http://localhost:4000/api/tickets        # expect JSON array of 3 tickets
curl -s http://localhost:4000/api/tickets/count  # expect {"count":<open ticket count>}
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
