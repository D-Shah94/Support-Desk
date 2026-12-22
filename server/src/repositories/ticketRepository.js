import { query } from "../db.js";

const SELECT_TICKET = `
    SELECT
        t.id, t.ticket_number, t.subject, t.description, t.status, t.priority, t.created_at, t.updated_at,
        r.email AS requester,
        r.name AS requester_name,
        a.email AS assignee,
        a.name AS assignee_name,
        (SELECT COUNT(*)::int FROM ticket_comments c WHERE c.ticket_id = t.id) AS comment_count,
        (SELECT COUNT(*)::int FROM ticket_attachments f WHERE f.ticket_id = t.id) AS attachment_count
    FROM tickets t
    JOIN users r ON r.id = t.requester_id
    LEFT JOIN users a on a.id = t.assignee_id
`;

// A ticket is "visible" to a user iff they are its requester or its assignee.
// Centralized here so every visibility-scoped query defines ownership the same way.
function visibleTo(placeholder) {
  return `(t.requester_id = ${placeholder} OR t.assignee_id = ${placeholder})`;
}

// findAllVisibleTo
export async function findAllVisibleTo(userId) {
  const { rows } = await query(
    `${SELECT_TICKET}
        WHERE ${visibleTo("$1")}
        ORDER BY
            CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
            t.created_at`,
    [userId],
  );
  return rows;
}

// findByIdVisibleTo
export async function findByIdVisibleTo(id, userId) {
  const { rows } = await query(
    `${SELECT_TICKET} WHERE t.id = $1 AND ${visibleTo("$2")}`,
    [id, userId],
  );
  // Returns null both when the ticket doesn't exist and when it exists but isn't
  // visible to userId — the two cases are indistinguishable by design.
  return rows[0] || null;
}

// countByStatusVisibleTo
export async function countByStatusVisibleTo(status, userId) {
  const { rows } = await query(
    `SELECT COUNT(*) FROM tickets t WHERE t.status = $1 AND ${visibleTo("$2")}`,
    [status, userId],
  );
  // PostgreSQL returns counts as strings (because counts can be massive).
  // We parse it into an integer for the frontend.
  return parseInt(rows[0].count, 10);
}

// Deliberately unscoped — the only caller is the /api/ready health check, which needs
// a raw table count with no notion of a requesting user. Every other query in this file
// is visibility-scoped; this is the one intentional exception, not an oversight.
export async function countAll() {
  const { rows } = await query(`SELECT COUNT(*) FROM tickets`);
  return parseInt(rows[0].count, 10);
}

export async function create({ subject, description, priority, requesterId }) {
  const { rows } = await query(
    `INSERT INTO tickets (subject, description, priority, requester_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [subject, description, priority, requesterId],
  );
  return findByIdVisibleTo(rows[0].id, requesterId);
}

async function findById(id) {
  const { rows } = await query(`${SELECT_TICKET} WHERE t.id = $1`, [id]);
  return rows[0] || null;
}

// Updates whichever of status/assigneeId/priority is provided, scoped by the same
// visibility rule as every read. Returns null if the id doesn't exist or isn't visible
// to userId — the two cases are indistinguishable by design, same as findByIdVisibleTo.
//
// The result is fetched via the unscoped findById, not findByIdVisibleTo: the UPDATE's
// own WHERE clause already proved userId was authorized (checked against the row's
// state *before* the update), so re-checking visibility against the *new* state would
// produce a false "not found" whenever the update itself removes the actor's own
// visibility (e.g. unassigning yourself from a ticket you don't also request).
export async function updateVisibleTo(id, userId, { status, assigneeId, priority }) {
  const sets = [];
  const values = [];
  let i = 1;

  if (status !== undefined) {
    sets.push(`status = $${i++}`);
    values.push(status);
  }
  if (assigneeId !== undefined) {
    sets.push(`assignee_id = $${i++}`);
    values.push(assigneeId);
  }
  if (priority !== undefined) {
    sets.push(`priority = $${i++}`);
    values.push(priority);
  }

  values.push(id, userId);
  const idPlaceholder = `$${i++}`;
  const userPlaceholder = `$${i}`;

  const { rows } = await query(
    `UPDATE tickets t SET ${sets.join(", ")}
        WHERE t.id = ${idPlaceholder} AND ${visibleTo(userPlaceholder)}
        RETURNING t.id`,
    values,
  );

  if (!rows[0]) return null;
  return findById(rows[0].id);
}
