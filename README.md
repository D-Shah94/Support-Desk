# Support Desk

A small full-stack application for browsing, creating, and updating support tickets. It's two independent applications in one repo, with no code shared between them:

- **`server/`** — a Node/Express + Postgres API (migrated with `node-pg-migrate`), with JWT-based auth scoping every ticket to whichever user is requesting it (visible only if they're the requester or assignee)
- **`web/`** — a React/Vite frontend that signs in against that API and lets a user browse their tickets, open one to edit its status/priority/assignee, and create new ones

The client has no router: `web/src/App.jsx` renders exactly one of three states (loading / a login-or-register form / the signed-in app) based on session state from a small `AuthProvider`/`useAuth()` context, and ticket list/detail/create navigation inside the app is handled by local component state rather than URL changes.

## Project Structure

`server/` is a small layered Express API: HTTP concerns live in `routes/`, business logic lives in `services/` (plain functions, no Express or SQL dependency), and SQL/Postgres-specific data access lives in `repositories/`. Cross-cutting concerns — typed errors, error-handling middleware, env config, domain constants, the DB connection pool, and Postgres migrations — each get their own directory so route handlers stay thin. Auth-specific primitives (password hashing, JWT signing/verifying) live in their own `auth/` directory, separate from the `requireAuth` middleware that consumes them.

`web/` is a Vite/React app with no router: `auth/` holds the `AuthProvider`/`useAuth()` context plus the `LoginForm`/`RegisterForm` components (registration is a client-side toggle inside the login screen, not a separate route); `pages/` holds the signed-in ticket screens, where `TicketsPage` owns list/detail/create as local state rather than URL params; reusable presentational pieces live in `components/`; the API client lives in `lib/api.js`; and `config.js` centralises environment-driven configuration (currently just the API base URL).

```
support-desk/
├── package.json              # root scripts: install/run both apps together (concurrently)
├── server/
│   ├── migrations/               # node-pg-migrate migrations (pgcrypto, users, tickets, updated_at trigger, last_login_at)
│   └── src/
│       ├── index.js              # entrypoint — starts the HTTP listener
│       ├── app.js                # buildApp(): helmet, cors, json body parsing, routes, error handling
│       ├── auth/                 # passwords.js (bcrypt hash/verify), tokens.js (sign/verify JWT access tokens)
│       ├── config/               # env-driven config (port, CORS origin, DATABASE_URL, JWT_SECRET, ACCESS_TOKEN_TTL, BCRYPT_ROUNDS)
│       ├── constants/            # ticket statuses, priorities, error codes, demo password
│       ├── data/                 # legacy in-memory tickets array — no longer wired up
│       ├── db.js                 # pg connection pool
│       ├── errors/               # AppError + notFound/validation/unauthenticated/conflict helpers
│       ├── middleware/           # notFoundHandler, errorHandler (incl. Postgres 22P02 -> 400), requireAuth, rateLimiters.js, requestLogger.js
│       ├── repositories/         # ticketRepository.js (user-scoped queries, incl. status/priority/assignee updates), userRepository.js
│       ├── routes/               # health.js, tickets.js (auth-gated: list/create/count/get/patch), auth.js (register/login/me), index.js
│       ├── scripts/              # seed.js, boot.js (module-load sanity check), smoke.js, smoke-auth.js
│       └── services/             # ticketService.js, userService.js (register), authService.js (login, getCurrentUser)
│   # *.test.js / *.int.test.js files sit next to the code they test throughout server/src/
│   # (see Testing below); vitest.config.js configures the runner.
└── web/
    └── src/
        ├── App.jsx               # loading / LoginForm / signed-in app — no router
        ├── main.jsx               # React entrypoint, wraps App in AuthProvider
        ├── config.js              # API_BASE, read from VITE_API_BASE
        ├── auth/
        │   ├── authContext.js     # AuthContext + useAuth()
        │   ├── AuthProvider.jsx   # token/user/loading state, signIn/signUp/signOut
        │   ├── LoginForm.jsx      # toggles to RegisterForm internally, no routing
        │   └── RegisterForm.jsx
        ├── lib/
        │   └── api.js             # ApiError, login, register, fetchCurrentUser, fetchTickets, fetchTicket, fetchTicketCount, createTicket, updateTicket
        ├── components/            # TicketCard, TicketList, ErrorMessage
        ├── pages/                 # TicketsPage (list/detail/create via local state), TicketDetailPage, CreateTicketPage
        └── test/                  # setup.js — Vitest/jsdom/@testing-library wiring (see Testing below)
```

## Getting Started

You'll need a running Postgres instance. Copy `server/.env.example` to `server/.env` and fill in `DATABASE_URL` and `JWT_SECRET` (the server refuses to start without a `JWT_SECRET` — generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`, and never commit the real value). `ACCESS_TOKEN_TTL`, `BCRYPT_ROUNDS`, `PORT`, and `CORS_ORIGIN` all have sane defaults if left blank.

Clone the repository, then from the **root** directory:

```bash
npm install          # installs root devDependencies (concurrently)
npm run install:all  # installs server/ and web/ dependencies
cd server
npm run migrate:up   # create the schema
npm run seed         # load dev data (4 users, 3 tickets; all users' password is "password123")
cd ..
npm run dev           # runs the API and the web app together, labelled "server"/"web"
```

The API listens on `http://localhost:4000`; the web app opens on Vite's dev server (proxying `/api/*` requests through to the API).

Other root-level scripts:

| Command              | Description                                         |
| -------------------- | --------------------------------------------------- |
| `npm run dev:server` | Run only the API, with `--watch`                    |
| `npm run dev:web`    | Run only the web app's Vite dev server              |
| `npm run build`      | Production build of the web PWA (`web/dist`)        |
| `npm run migrate:up` | Apply pending Postgres migrations                   |
| `npm start`          | Start the server (serves `web/dist` if built)       |
| `npm run start:prod` | Build the web PWA and start the unified server      |

### One-Command Hosting & Installable PWA

When `web/dist` is built (`npm run build`), the Express server automatically serves both the `/api/*` endpoints and the React/Vite PWA from a **single URL** — no separate static host or cross-origin setup needed.

To launch Support Desk + PostgreSQL together with Docker:

```bash
docker compose up --build
```

Then open `http://localhost:4000` (or your HTTPS deployment URL on Cloud Run, Render, Railway, or Fly.io):
- **Desktop (Chrome / Edge)**: Click **Install app** in the header (or the install icon in the address bar) to pin Support Desk to your Dock, Start Menu, or desktop.
- **Android (Chrome)**: Tap **Install app** to add it to your home screen as a full-screen app.
- **iPhone / iPad (Safari)**: Tap **Share → Add to Home Screen** (an in-app hint guides users through this automatically).

### Desktop Companion Browser Extension (`extension/`)

For desktop Chrome/Edge users who want 1-click issue reporting from any webpage, this repo includes a Manifest V3 Side Panel extension in `extension/`:
- **1-click Screenshot & Page Link**: Snap the active tab and attach the page URL straight to a new ticket.
- **Live Open-Ticket Badge**: Displays your open ticket count right on the toolbar icon.
- **30-second setup**: Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the `extension/` folder (see `extension/README.md`).

### Everyday Support Workflows

- **Comments & Replies**: Every ticket has a chronological conversation thread with instant reply posting (`GET/POST /api/tickets/:id/comments`).
- **Screenshots & Mobile Photos**: Attach up to 5 PNG/JPG/WebP/GIF screenshots per ticket (from mobile camera/photos, drag-and-drop, clipboard paste `Ctrl+V`/`⌘+V`, or the companion extension) with full-screen lightbox viewing.
- **Teammate Assignment**: Pick any teammate from the **Assignee** dropdown (`GET /api/users`) or use the 1-click **Assign to me** / **Unassign** buttons.

The web app reads its configuration from `web/.env`:

- `VITE_API_PROXY_TARGET` — where the Vite dev server proxies `/api/*` requests (defaults to `http://localhost:4000`)
- `VITE_API_BASE` — base URL the client prefixes onto API requests; leave empty to use the dev proxy or same-origin hosting above

## Testing

Both apps have an automated Vitest suite, plus the original manual smoke scripts —
the two are complementary, not redundant: Vitest covers isolated logic (and one
deliberate real-database regression test), while the smoke scripts exercise a
genuinely running server end to end.

```bash
cd server
npm test               # unit tests - repository/DB layer mocked, no DB needed
npm run test:integration  # the one test that needs a real, migrated Postgres
npm run test:watch      # either, in watch mode

cd web
npm test                # component tests (Vitest + React Testing Library, jsdom)
npm run test:watch
```

Server unit tests cover `ticketService`/`userService` validation (length caps,
email format, status/priority enums, error-code mapping). The one integration test
(`ticketRepository.int.test.js`) verifies the self-unassign visibility fix directly
against Postgres — some things can only be genuinely confirmed against real
database behavior, not a mock. Web tests cover `ErrorMessage`, `LoginForm`/
`RegisterForm`, and `TicketsPage`'s state machine (loading/empty/list states, the
delayed return-to-list flow, and the merge-vs-remove branching on ticket updates).

Test files sit next to the code they test (e.g. `ticketService.test.js` beside
`ticketService.js`); `*.int.test.js` is the naming convention for anything needing a
real database, kept out of the default `npm test` run.

Manual smoke scripts, run from `server/`:

```bash
npm run boot        # sanity check: does the module graph even load? no network/DB, runs in under a second
npm run smoke:auth  # register -> me -> login, plus 401 negative cases, against a fresh throwaway user
npm run smoke       # health/ready, then tickets list/count/get-by-id as the seeded alice@example.com user
```

`smoke` requires Postgres to be running and migrated/seeded (`npm run migrate:up && npm run seed`) and the server to be running (`npm run dev:server` or `npm run dev` from the root); `smoke:auth` and `boot` don't need a seeded DB. Both smoke scripts print PASS/FAIL per check and exit non-zero on any failure; override the target host with `SMOKE_BASE_URL` (default `http://localhost:4000`).

For local dev, `npm run smoke:local` chains `npm run seed && npm run smoke` as a convenience — since it inherits `seed`'s destructive truncate of `users`/`tickets`, only run it against a local DB, never a shared/staging one, and don't treat it as a substitute for `boot` or `smoke:auth`.

Manual curl reference, now that tickets require a bearer token:

```bash
curl -s http://localhost:4000/api/health         # expect {"status":"ok"}
curl -s http://localhost:4000/api/ready          # expect {"status":"ready","tickets":<count>}

TOKEN=$(curl -s -X POST http://localhost:4000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"alice@example.com","password":"password123"}' | jq -r .token)

curl -s http://localhost:4000/api/tickets -H "Authorization: Bearer $TOKEN"        # expect a JSON array
curl -s http://localhost:4000/api/tickets/count -H "Authorization: Bearer $TOKEN"  # expect {"count":<open ticket count>}
curl -s http://localhost:4000/api/tickets                                          # expect 401 with no token
```

For the web app:

```bash
cd web && npm run lint
```

## Troubleshooting

**`Error: listen EADDRINUSE: address already in use :::4000`** — a previous `npm run dev` (or `dev:server`) process is still running and holding port 4000, usually left over from a terminal that was closed instead of stopped cleanly. Find and stop it:

```powershell
# PowerShell
Get-NetTCPConnection -LocalPort 4000 | Select-Object OwningProcess
Stop-Process -Id <OwningProcess> -Force
```

```bash
# macOS/Linux
lsof -i :4000
kill <PID>
```

Then re-run `npm run dev`.

**`{"error":{"code":"RATE_LIMITED",...}}` / `429` on `/api/auth/login`** — not a bug:
login and register share a limiter capped at 10 requests per 15 minutes per IP
(`server/src/middleware/rateLimiters.js`). Easy to hit by hand while manually
poking at the app (e.g. repeatedly testing wrong-password cases). Wait out the
window, or restart the server to reset the in-memory counter.

**`npm error code EALLOWSCRIPTS` on `npm run install:all`** — this project's dependencies (`pg`, `node-pg-migrate`, `express`, `cors`, `helmet`, `dotenv`, `react`, `react-dom`, `react-router`, `concurrently`) have no install-time scripts, so this isn't a project issue. It happens when your global npm config (e.g. an `allow-scripts` entry in `~/.npmrc`, often set for an unrelated global CLI tool) leaks into the nested `npm install` as an inherited environment variable, which npm then blocks for project-scoped installs. Work around it by running the two installs directly instead of through `npm run`:

```bash
npm install --prefix server
npm install --prefix web
```

## What I've Learned

Key concepts and decisions from building this project — useful as a checklist for technical interview prep:

- [ ] Structuring an Express API in layers (`routes` → `services` → `repositories`), keeping route handlers thin
- [ ] Centralised error handling via a typed `AppError` plus `notFoundHandler`/`errorHandler` middleware, instead of ad-hoc try/catch in every route
- [ ] Migrating off in-memory data to Postgres: schema migrations (`node-pg-migrate`), a connection pool, and mapping driver-level errors (e.g. Postgres `22P02`) to HTTP status codes at the error-handling boundary
- [ ] Environment-driven configuration: `dotenv` on the server, Vite's `import.meta.env` and `loadEnv` on the client
- [ ] Trade-offs between a dev proxy (`vite.config.js` `server.proxy`) and an explicit `API_BASE` for talking to an API across environments
- [ ] Client-side routing with `react-router` (`BrowserRouter`, `Routes`, `Route`, `Navigate`)
- [ ] Separating presentational components (`components/`) from page-level components (`pages/`)
- [ ] Writing a REST contract down as a spec before implementing it (see `specs/ticket-detail-view.md`) — status codes, JSON error shape, acceptance criteria
- [ ] Orchestrating a two-app monorepo from a root `package.json` using `concurrently`
- [ ] JWT-based auth: password hashing with bcrypt, signing/verifying short-lived access tokens, an anti-enumeration login check (constant-shape failure whether the account exists or the password's wrong), and scoping data queries to the authenticated user instead of trusting a client-supplied id
- [ ] Writing smoke tests as small Node scripts instead of plain `curl` — a fast no-DB "does it even boot" check, an isolated auth-flow check, and a broader health/ready/tickets check, each with clear PASS/FAIL output
- [ ] Centralizing client auth/session state in a React Context (`AuthProvider`/`useAuth()`) instead of scattering `localStorage` reads and ad hoc effects across pages
- [ ] Lifting state up via callback props (`onUpdate`, `onCreated`, `onTicketsChanged`, `onSessionExpired`) to keep sibling views — a ticket's detail edit, the list, the header's open-ticket count — in sync without a global store
- [ ] Deciding to drop client-side routing once it wasn't earning its complexity (no deep-linking was actually built on top of it), rather than keeping it out of habit
- [ ] Auditing a working app for production-readiness after the fact: rate limiting (`express-rate-limit` on auth routes), server-side field validation independent of client-side checks, fail-fast DB connection/statement timeouts, and a startup guard against deploying with a wildcard CORS origin
- [ ] Deciding what to automate-test and how: mock the repository layer for fast, DB-free unit tests of validation logic, but write one real-database integration test for behavior that can only be genuinely verified against actual Postgres semantics (the self-unassign visibility fix) — testing depth where it matters instead of blanket coverage

## Help

No issue tracker or support channel is set up for this project yet.

## Authors

- D-Shah94

## Licence

MIT
