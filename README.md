# Support Desk

A small full-stack application for browsing support tickets. It's two independent applications in one repo, with no code shared between them:

- **`server/`** — a Node/Express API that serves ticket data
- **`web/`** — a React/Vite frontend that presents it

This is Week 1 scope: data lives in memory (no database), and there's no authentication layer yet.

## Project Structure

`server/` is a small layered Express API: HTTP concerns live in `routes/`, data-access logic lives in `services/` (plain functions, no Express dependency), and the in-memory dataset lives in `data/`. Cross-cutting concerns — typed errors, error-handling middleware, env config, domain constants, and an async-handler wrapper — each get their own directory so route handlers stay thin.

`web/` is a Vite/React app: routed screens live in `pages/`, reusable presentational pieces live in `components/`, the API client lives in `lib/api.js`, and `config.js` centralises environment-driven configuration (currently just the API base URL).

```
support-desk/
├── package.json              # root scripts: install/run both apps together (concurrently)
├── server/
│   └── src/
│       ├── index.js              # entrypoint — starts the HTTP listener
│       ├── app.js                # buildApp(): helmet, cors, json body parsing, routes, error handling
│       ├── config/               # env-driven config (port, CORS origin)
│       ├── constants/            # ticket statuses, priorities, error codes
│       ├── data/                 # in-memory tickets array
│       ├── errors/               # AppError + notFound/validation helpers
│       ├── middleware/           # notFoundHandler, errorHandler
│       ├── routes/               # health.routes.js, tickets.routes.js, index.js
│       ├── services/             # ticketService.js — data access, no Express dependency
│       └── utils/                # asyncHandler.js
└── web/
    └── src/
        ├── App.jsx               # BrowserRouter + Routes (react-router)
        ├── main.jsx               # React entrypoint
        ├── config.js              # API_BASE, read from VITE_API_BASE
        ├── lib/
        │   └── api.js             # fetchTickets, fetchTicketById
        ├── components/            # TicketCard, TicketList, ErrorMessage
        └── pages/                 # TicketsPage, TicketDetailPage
```

## Getting Started

There's no containerized setup for this project — it's Week 1 scope (in-memory data, no database), so everything runs directly with Node and npm.

Clone the repository, then from the **root** directory:

```bash
npm install          # installs root devDependencies (concurrently)
npm run install:all  # installs server/ and web/ dependencies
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

With the server running (`npm run dev:server` or `npm run dev` from the root), run these smoke tests:

```bash
curl -s http://localhost:4000/api/health      # expect {"status":"ok"}
curl -s http://localhost:4000/api/ready       # expect {"status":"ready","tickets":<count>}
curl -s http://localhost:4000/api/tickets     # expect a JSON array of tickets
curl -s http://localhost:4000/api/tickets/1   # expect a single ticket object (200), or {"error": "..."} (404)
```

For the web app:

```bash
cd web && npm run lint
```

## What I've Learned

Key concepts and decisions from building this project — useful as a checklist for technical interview prep:

- [ ] Structuring an Express API in layers (`routes` → `services` → `data`), keeping route handlers thin
- [ ] Centralised error handling via a typed `AppError` plus `notFoundHandler`/`errorHandler` middleware, instead of ad-hoc try/catch in every route
- [ ] Wrapping async route handlers (`asyncHandler`) so rejected promises are forwarded to Express's error-handling middleware
- [ ] Environment-driven configuration: `dotenv` on the server, Vite's `import.meta.env` and `loadEnv` on the client
- [ ] Trade-offs between a dev proxy (`vite.config.js` `server.proxy`) and an explicit `API_BASE` for talking to an API across environments
- [ ] Client-side routing with `react-router` (`BrowserRouter`, `Routes`, `Route`, `Navigate`)
- [ ] Separating presentational components (`components/`) from routed page components (`pages/`)
- [ ] Writing a REST contract down as a spec before implementing it (see `specs/ticket-detail.md`) — status codes, JSON error shape, acceptance criteria
- [ ] Orchestrating a two-app monorepo from a root `package.json` using `concurrently`
- [ ] Writing smoke tests as plain `curl` checks against expected status codes and JSON shape

## Help

No issue tracker or support channel is set up for this project yet.

## Authors

- D-Shah94

## Licence

MIT
