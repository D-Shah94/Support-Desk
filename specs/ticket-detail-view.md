# Brief: Add a Ticket Detail View (consuming `GET /api/tickets/:id`)

## Goal
Surface the existing `GET /api/tickets/:id` endpoint in the React app by adding a
**ticket detail view** — a screen that fetches a single ticket by its id and renders it,
handling the loading, not-found (`404`), and error states cleanly.

Work in small, reviewable commits. The app should start and existing views should keep
working after every commit. Follow `CLAUDE.md` conventions if present, and reuse the app's
existing data-fetching and component patterns — do not introduce a new state library or
fetch wrapper unless one is already in use.

---

## Scope

### 1. Routing
- Add a route for a single ticket, e.g. `/tickets/:id`.
- The list view's ticket rows/cards should link to this route (pass the ticket `id`).
- If the app has no router yet, add one consistent with the stack (e.g. React Router) and
  note that decision in the commit.

### 2. Data fetching
- On mount (and whenever the `id` param changes), fetch `GET /api/tickets/:id`.
- Read the `id` from the route params, not from props hard-coded upstream.
- Reuse the existing fetch/axios/query approach already in the codebase.

### 3. States to handle
- **Loading** — show a lightweight loading indicator while the request is in flight.
- **Success (`200`)** — render the ticket fields (title, description, status, id, and any
  others the API returns).
- **Not found (`404`)** — show a clear "Ticket not found" message, not a crash or a blank
  screen. (Recall `GET /api/tickets/999` returns `404`.)
- **Error (network / `5xx`)** — show a generic error message with a way to retry.

### 4. Navigation
- Provide a "back to list" affordance so the detail view isn't a dead end.

---

## Commit checkpoints
- **Commit 1** — Route + navigation: add `/tickets/:id`, link list rows to it, render a
  placeholder detail component.
- **Commit 2** — Fetch + success state: load the ticket by id and render its fields.
- **Commit 3** — Loading / `404` / error states.

Use concise, conventional commit messages, e.g.
`feat(ui): add ticket detail route`, `feat(ui): fetch and render single ticket`.

---

## Acceptance check (with the app running)
1. Clicking a ticket in the list navigates to `/tickets/:id` and shows that ticket's details.
2. Navigating directly to a valid id (e.g. `/tickets/2`) loads and renders correctly.
3. An unknown id (e.g. `/tickets/999`) shows the "not found" message, not an error/blank page.
4. A brief loading state is visible before data arrives.
5. "Back to list" returns to the ticket list.

Note the manual verification steps in the final commit or PR description.

---

## Decisions to confirm before starting
- **Router**: does the app already use React Router (or another router), or does one need
  adding?
- **Data fetching**: plain `fetch`, `axios`, React Query / SWR, or a custom hook — match
  whatever exists.
- **Field set**: which fields does `GET /api/tickets/:id` actually return? Render those.
