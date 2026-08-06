# Ticket Detail View

**Status: implemented**, and now materially different from the original brief
below this line's history — this document has been updated to describe what's
actually built, not what was originally proposed.

## Summary

A screen that shows one ticket's full detail, lets the signed-in user edit its
status/priority/assignee, and reports those edits back to the list so it never
goes stale. Originally scoped as read-only; editing was added afterward.

## Architecture

- **No router.** The whole app dropped `react-router` — `App.jsx` renders
  exactly one of loading / `LoginForm` / the signed-in app, with no URL-based
  navigation anywhere. There is no `/tickets/:id` route, and none is planned
  unless real deep-linking becomes a concrete need.
- **State-based navigation instead:** `TicketsPage.jsx` holds a `selectedId`
  local state value. Clicking a ticket in `TicketList` calls `onSelect(id)`,
  which swaps the list out for `<TicketDetailPage id={selectedId} .../>` in
  place. "Back to tickets" just clears `selectedId` — no history, no reload.
- **Auth-gated throughout:** every request carries a bearer token from
  `useAuth()`. A `401` (expired/invalid token) triggers `onSessionExpired`
  (signs the user out), rather than being shown as a local error — added after
  discovering the original view had no way to recover once a token expired.

## Data fetching

`GET /api/tickets/:id` via `fetchTicket(id, token)` (`web/src/lib/api.js`),
triggered by an effect in `TicketDetailPage.jsx` keyed on `[id, retryCount,
token]`, guarded with a `cancelled` flag to avoid setting state after unmount.

## States handled

- **Loading** — `"Loading ticket…"`.
- **Success (200)** — full ticket rendered, including editable Status,
  Priority, and Assignee controls.
- **Not found (404)** — the server's own message (e.g. `"Ticket <id> not
  found"`) plus a back-to-list button.
- **Unauthorized (401)** — signs the user out via `onSessionExpired` instead
  of rendering an error (access tokens expire after 15 minutes with no
  refresh mechanism; this state didn't exist in the original brief).
- **Other errors (network/5xx)** — the server's message with a Retry button,
  plus a back-to-list button.

## Editing (beyond the original read-only scope)

- **Status** — `open`/`pending`/`closed` dropdown → `PATCH /api/tickets/:id`.
- **Priority** — `low`/`medium`/`high` dropdown → `PATCH /api/tickets/:id`
  (added after the view first shipped read-only).
- **Assignee** — "Assign to me" / "Unassign" buttons → `PATCH
  /api/tickets/:id` with `assigneeId` set to the current user or `null`.
- Every successful edit calls `onUpdate(updatedTicket)`, which the parent
  `TicketsPage` uses to merge the change into its list (so the `TicketCard`
  reflects it immediately) and to refresh the header's open-ticket count via
  `onTicketsChanged` — neither requires a page reload.

## Navigation

"Back to tickets" clears local component state (`onBack`); there is no
URL or browser history involved.

## API contract (actual)

`GET /api/tickets/:id`
- `200`: ticket object — `id`, `subject`, `description`, `status`,
  `priority`, `created_at`, `updated_at`, `requester` (email),
  `requester_name`, `assignee` (email or `null`), `assignee_name` (or
  `null`).
- `404`: `{ "error": { "code": "NOT_FOUND", "message": "Ticket <id> not found" } }`
- `401`: `{ "error": { "code": "UNAUTHENTICATED", "message": "..." } }` if no
  token, an invalid token, or an expired token.

`PATCH /api/tickets/:id`
- Body: any of `{ status, priority, assigneeId }` — at least one required.
- `200`: the updated ticket object, same shape as the `GET` response.
- `400 VALIDATION`: an invalid `status`/`priority` value, an unknown
  `assigneeId`, or none of the three fields provided.
- `404`: ticket doesn't exist or isn't visible to the requester (requester or
  assignee only — the two cases are indistinguishable by design).

Note: `assignee_name` is rendered on the detail view ("Assigned to: ..."),
falling back to `assignee`, then `"Unassigned"`. `created_at`, `updated_at`,
and `requester_name` are still returned by the API but not currently
rendered anywhere in the UI — available for a future revision if needed.

## Out of scope (still, today)

- Pagination, search, or filtering on the ticket list.
- Assigning to anyone other than "me" or "nobody" — no picking a specific
  teammate from a list.
- A real `/tickets/:id` route — deliberately dropped along with the rest of
  the app's router usage (see "Architecture" above).
