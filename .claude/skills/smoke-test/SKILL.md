---
name: smoke-test
description: Manually smoke-test the support-desk API (boot check, auth flow, tickets endpoints) via npm scripts or curl, once server+Postgres are running and seeded.
---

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
