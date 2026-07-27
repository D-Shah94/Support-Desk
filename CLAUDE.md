# support-desk

Small full-stack app for browsing support tickets: a Node/Express API serves ticket data and a React/Vite frontend lists it. Week 1 scope only — data lives in memory, no database yet.

## Stack

- **Web**: React 19 + Vite 8 (`web/`), with `react-router-dom` for client-side routing
- **API**: Node + Express 4, ESM (`server/`), with `helmet` for security headers
- **Data**: in-memory array (`server/src/data/tickets.js`) — no database in Week 1

## Commands

**Server** (`cd server`)
- `npm start` — run the API on `http://localhost:4000`
- `npm run dev` — same, with `--watch`

**Web** (`cd web`)
- `npm run dev` — start Vite dev server
- `npm run build` — production build
- `npm run preview` — preview the build
- `npm run lint` — eslint

**Smoke tests** (server must be running)
```
curl -s http://localhost:4000/api/health    # expect {"status":"ok"}
curl -s http://localhost:4000/api/ready     # expect {"status":"ready","tickets":<count>}
curl -s http://localhost:4000/api/tickets   # expect JSON array of 3 tickets
```

## Code conventions

- Every API route returns JSON.
- Errors are returned as `{ "error": "<message>" }` with the correct HTTP status code (400/404/500 etc.) — never a 200 with an error payload.
- The client calls the API via relative `/api/...` paths (proxied to the API in dev via `vite.config.js`), never a hardcoded host.
- The client's fetch helper (`web/src/services/ticketsApi.js`) throws on a non-`ok` response — callers always get either resolved data or a thrown error, never a silently-successful error body.

## Directory norms

- API routes: `server/src/routes/`
- API request-handling logic: `server/src/controllers/`
- In-memory data: `server/src/data/`
- Error types/middleware: `server/src/errors/`, `server/src/middleware/`
- Client pages: `web/src/pages/`
- Client presentational components: `web/src/components/`
- Client API calls: `web/src/services/`
- Client routes are defined in `web/src/App.jsx` (wrapped in `BrowserRouter`); each route's screen is a component in `web/src/pages/`

## Do not

- No database — data stays in-memory for now.
- No auth/authentication layer yet.
- No unapproved dependencies — additions must be explicit and minimal (currently: `express`, `cors`, `helmet` on the API; `react`, `react-dom`, `react-router-dom` on the web).
- Never commit `node_modules/` or secrets (`.env`, API keys) — already enforced by `.gitignore`.
