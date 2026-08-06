# support-desk

Small full-stack app for browsing support tickets: a Node/Express + Postgres API serves ticket data, scoped per authenticated user, and a React/Vite frontend lets that user sign in, browse their tickets, create new ones, and edit status/priority/assignee.

## Stack

- **Data**: The old in-memory array (`server/src/data/tickets.js`) is no longer wired up — ticket data is Postgres-backed via `pg`/`node-pg-migrate`.
- **Auth**: JWT end to end. Server side: `server/src/auth/` (password hashing, token sign/verify) + `server/src/middleware/requireAuth.js`. Client side: `web/src/auth/AuthProvider.jsx` centralizes token/user/loading state behind a `useAuth()` hook (`web/src/auth/authContext.js`) — read session state via `useAuth()`, never by reading `localStorage` directly from a component.
- **Client navigation**: no router. `web/src/App.jsx` renders exactly one of three states (loading / `LoginForm` / the signed-in app) based on `useAuth()`. Inside the app, `TicketsPage` swaps list/detail/create via local component state, not URL changes — don't reintroduce a router without discussion (see `specs/ticket-detail-view.md` for why it was dropped).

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
- A `401` from any authenticated request means the token is expired or invalid — route it to the `onSessionExpired`/`signOut` path so the user is signed out, not shown as a generic inline error (see how `TicketsPage.jsx`, `TicketDetailPage.jsx`, and `CreateTicketPage.jsx` each check `err.status === 401`).

## Do not

- Auth is JWT-based (`server/src/auth/`, `server/src/middleware/requireAuth.js`, `web/src/auth/`) — don't introduce a second auth mechanism (sessions, cookies, OAuth) without discussion.
- Don't add client-side routing back without discussion — `App.jsx` deliberately dropped `react-router` in favor of a plain three-state render.
- No unapproved dependencies — additions must be explicit and minimal (currently: `express`, `cors`, `helmet`, `pg`, `node-pg-migrate`, `dotenv`, `bcryptjs`, `jsonwebtoken` on the API; `react`, `react-dom`, `react-router` on the web — `react-router` is currently installed but unused in the app itself, kept in case real per-ticket deep-linking gets added later).
- Never commit `node_modules/` or secrets (`.env`, API keys) — already enforced by `.gitignore`.
