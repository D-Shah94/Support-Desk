import { query } from "../db.js";

const SELECT_COMMENT = `
  SELECT
    c.id,
    c.ticket_id,
    c.body,
    c.created_at,
    u.id AS author_id,
    u.name AS author_name,
    u.email AS author_email
  FROM ticket_comments c
  JOIN users u ON u.id = c.author_id
`;

export async function findAllForTicket(ticketId) {
  const { rows } = await query(
    `${SELECT_COMMENT}
     WHERE c.ticket_id = $1
     ORDER BY c.created_at ASC, c.id ASC`,
    [ticketId],
  );
  return rows;
}

export async function create({ ticketId, authorId, body }) {
  const { rows } = await query(
    `INSERT INTO ticket_comments (ticket_id, author_id, body)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [ticketId, authorId, body],
  );

  // Touch ticket updated_at so fresh replies bubble up in activity timestamps.
  await query(`UPDATE tickets SET updated_at = now() WHERE id = $1`, [ticketId]);

  const { rows: created } = await query(`${SELECT_COMMENT} WHERE c.id = $1`, [rows[0].id]);
  return created[0];
}
