# Support Desk

A small full-stack application for browsing support tickets. It's two independent applications in one repo, with no code shared between them:

- **`server/`** — a Node/Express API that serves ticket data
- **`web/`** — a React/Vite frontend that presents it

Week 2 scope: ticket data is now backed by Postgres (migrated with `node-pg-migrate`); there's still no authentication layer yet.

## Project Structure

`server/` is a small layered Express API: HTTP concerns live in `routes/`, business logic lives in `services/` (plain functions, no Express or SQL dependency), and SQL/Postgres-specific data access lives in `repositories/`. Cross-cutting concerns — typed errors, error-handling middleware, env config, domain constants, the DB connection pool, and Postgres migrations — each get their own directory so route handlers stay thin.

`web/` is a Vite/React app: routed screens live in `pages/`, reusable presentational pieces live in `components/`, the API client lives in `lib/api.js`, and `config.js` centralises environment-driven configuration (currently just the API base URL).

```
support-desk/
├── package.json              # root scripts: install/run both apps together (concurrently)
├── server/
│   ├── migrations/               # node-pg-migrate migrations (pgcrypto, users, tickets, updated_at trigger)
│   └── src/
│       ├── index.js              # entrypoint — starts the HTTP listener
│       ├── app.js                # buildApp(): helmet, cors, json body parsing, routes, error handling
│       ├── config/               # env-driven config (port, CORS origin, DATABASE_URL)
│       ├── constants/            # ticket statuses, priorities, error codes
│       ├── data/                 # legacy in-memory tickets array — no longer wired up
│       ├── db.js                 # pg connection pool
│       ├── errors/               # AppError + notFound/validation helpers
│       ├── middleware/           # notFoundHandler, errorHandler (incl. Postgres 22P02 -> 400)
│       ├── repositories/         # ticketRepository.js — SQL queries against Postgres
│       ├── routes/               # health.routes.js, tickets.routes.js, index.js
│       ├── scripts/              # seed.js — resets and reseeds dev data
│       └── services/             # ticketService.js — business logic, no Express/SQL dependency
└── web/
    └── src/
        ├── App.jsx               # BrowserRouter + Routes (react-router)
        ├── main.jsx               # React entrypoint
        ├── config.js              # API_BASE, read from VITE_API_BASE
        ├── lib/
        │   └── api.js             # fetchTickets, fetchTicketById, fetchOpenTicketCount
        ├── components/            # TicketCard, TicketList, ErrorMessage
        └── pages/                 # TicketsPage, TicketDetailPage
```

## Getting Started

You'll need a running Postgres instance. Copy `server/.env.example` to `server/.env` and fill in `DATABASE_URL` (and `PORT`/`CORS_ORIGIN` if you want non-defaults).

Clone the repository, then from the **root** directory:

```bash
npm install          # installs root devDependencies (concurrently)
npm run install:all  # installs server/ and web/ dependencies
cd server
npm run migrate:up   # create the schema
npm run seed         # load dev data (3 users, 3 tickets)
cd ..
npm run dev           # runs the API and the web app together, labelled "server"/"web"
```

The API listens on `http://localhost:4000`; the web app opens on Vite's dev server (proxying `/api/*` requests through to the API).

Other root-level scripts:

| Command              | Description                            |
| -------------------- | -------------------------------------- |
| `npm run dev:server` | Run only the API, with `--watch`       |
| `npm run dev:web`    | Run only the web app's Vite dev server |
| `npm run build`      | Production build of the web app        |
| `npm start`          | Start the API (no watch)               |

The web app reads its configuration from `web/.env`:

- `VITE_API_PROXY_TARGET` — where the Vite dev server proxies `/api/*` requests (defaults to `http://localhost:4000`)
- `VITE_API_BASE` — base URL the client prefixes onto API requests; leave empty to use the dev proxy above

## Testing

With Postgres running and migrated/seeded, and the server running (`npm run dev:server` or `npm run dev` from the root), run these smoke tests:

```bash
curl -s http://localhost:4000/api/health          # expect {"status":"ok"}
curl -s http://localhost:4000/api/ready           # expect {"status":"ready","tickets":<count>}
curl -s http://localhost:4000/api/tickets         # expect a JSON array of tickets
curl -s http://localhost:4000/api/tickets/count   # expect {"count":<open ticket count>}
curl -s http://localhost:4000/api/tickets/<uuid>  # expect a single ticket object (200), or {"error":"..."} (404)
```

For the web app:

```bash
cd web && npm run lint
```

## What I've Learned

Key concepts and decisions from building this project — useful as a checklist for technical interview prep:

- [ ] Structuring an Express API in layers (`routes` → `services` → `repositories`), keeping route handlers thin
- [ ] Centralised error handling via a typed `AppError` plus `notFoundHandler`/`errorHandler` middleware, instead of ad-hoc try/catch in every route
- [ ] Migrating off in-memory data to Postgres: schema migrations (`node-pg-migrate`), a connection pool, and mapping driver-level errors (e.g. Postgres `22P02`) to HTTP status codes at the error-handling boundary
- [ ] Environment-driven configuration: `dotenv` on the server, Vite's `import.meta.env` and `loadEnv` on the client
- [ ] Trade-offs between a dev proxy (`vite.config.js` `server.proxy`) and an explicit `API_BASE` for talking to an API across environments
- [ ] Client-side routing with `react-router` (`BrowserRouter`, `Routes`, `Route`, `Navigate`)
- [ ] Separating presentational components (`components/`) from routed page components (`pages/`)
- [ ] Writing a REST contract down as a spec before implementing it (see `specs/ticket-detail-view.md`) — status codes, JSON error shape, acceptance criteria
- [ ] Orchestrating a two-app monorepo from a root `package.json` using `concurrently`
- [ ] Writing smoke tests as plain `curl` checks against expected status codes and JSON shape

## Help

No issue tracker or support channel is set up for this project yet.

## Authors

- D-Shah94

## Licence

MIT
