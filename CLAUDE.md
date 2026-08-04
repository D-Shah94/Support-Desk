# support-desk

Small full-stack app for browsing support tickets: a Node/Express API serves ticket data and a React/Vite frontend lists it. Week 2 — ticket data is now backed by Postgres.

## Stack

- **Data**: The old in-memory array (`server/src/data/tickets.js`) is no longer wired up — ticket data is Postgres-backed via `pg`/`node-pg-migrate`.

## Commands

**Server** (`cd server`)
- `npm run migrate:up` / `npm run migrate:down` — apply/roll back Postgres migrations
- `npm run seed` — reset and reseed dev data (truncates `users`/`tickets`)
- Smoke tests: see the `smoke-test` skill.

## Code conventions

- Every API route returns JSON.
- Errors are returned as `{ "error": { "code": "...", "message": "..." } }` with the correct HTTP status code (400/404/500 etc.) — never a 200 with an error payload.
- The client calls the API via relative `/api/...` paths (proxied to the API in dev via `vite.config.js`), never a hardcoded host.
- The client's fetch helper (`web/src/lib/api.js`) throws on a non-`ok` response — callers always get either resolved data or a thrown error, never a silently-successful error body.

## Do not

- Auth is JWT-based (`server/src/auth/`, `server/src/middleware/requireAuth.js`) — don't introduce a second auth mechanism (sessions, cookies, OAuth) without discussion.
- No unapproved dependencies — additions must be explicit and minimal (currently: `express`, `cors`, `helmet`, `pg`, `node-pg-migrate`, `dotenv` on the API; `react`, `react-dom`, `react-router` on the web).
- Never commit `node_modules/` or secrets (`.env`, API keys) — already enforced by `.gitignore`.
