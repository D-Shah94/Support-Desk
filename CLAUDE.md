# support-desk

Small full-stack app for browsing support tickets: a Node/Express API serves ticket data and a React/Vite frontend lists it. Week 1 scope only — data lives in memory, no database yet.

## Stack

- **Web**: React 19 + Vite 8 (`web/`)
- **API**: Node + Express 4, ESM (`server/`)
- **Data**: in-memory array (`server/src/data/tickets.js`) — no database in Week 1

## Commands

**Server** (`cd server`)
- `npm start` — run the API on `http://localhost:4000`
- `npm run dev` — same, with `--watch`

**Web** (`cd web`)
- `npm run dev` — start Vite dev server
- `npm run build` — production build
- `npm run preview` — preview the build
- `npm run lint` — oxlint

**Smoke tests** (server must be running)
```
curl -s http://localhost:4000/api/health    # expect {"status":"ok"}
curl -s http://localhost:4000/api/tickets   # expect JSON array of 3 tickets
```

## Directory norms

- API routes: `server/src/routes/`
- API request-handling logic: `server/src/controllers/`
- In-memory data: `server/src/data/`
- Client pages: `web/src/pages/`
- Client presentational components: `web/src/components/`
- Client API calls: `web/src/services/`

## Do not

- No database — data stays in-memory for now.
- No auth/authentication layer yet.
- No unapproved dependencies — additions must be explicit and minimal (currently: `express`, `cors` on the API; `react`, `react-dom` on the web).
- Never commit `node_modules/` or secrets (`.env`, API keys) — already enforced by `.gitignore`.
