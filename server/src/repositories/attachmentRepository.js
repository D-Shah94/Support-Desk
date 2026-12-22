import { query } from "../db.js";

const SELECT_META = `
  SELECT
    a.id,
    a.ticket_id,
    a.filename,
    a.mime_type,
    a.size_bytes,
    a.created_at,
    u.id AS uploader_id,
    u.name AS uploader_name,
    u.email AS uploader_email
  FROM ticket_attachments a
  JOIN users u ON u.id = a.uploader_id
`;

export async function findAllForTicket(ticketId) {
  const { rows } = await query(
    `${SELECT_META}
     WHERE a.ticket_id = $1
     ORDER BY a.created_at ASC, a.id ASC`,
    [ticketId],
  );
  return rows;
}

export async function countForTicket(ticketId) {
  const { rows } = await query(
    `SELECT COUNT(*)::int AS count FROM ticket_attachments WHERE ticket_id = $1`,
    [ticketId],
  );
  return rows[0].count;
}

export async function create({ ticketId, uploaderId, filename, mimeType, sizeBytes, data }) {
  const { rows } = await query(
    `INSERT INTO ticket_attachments (ticket_id, uploader_id, filename, mime_type, size_bytes, data)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [ticketId, uploaderId, filename, mimeType, sizeBytes, data],
  );

  await query(`UPDATE tickets SET updated_at = now() WHERE id = $1`, [ticketId]);

  const { rows: created } = await query(`${SELECT_META} WHERE a.id = $1`, [rows[0].id]);
  return created[0];
}

export async function findDataByIdForTicket(ticketId, attachmentId) {
  const { rows } = await query(
    `SELECT id, filename, mime_type, size_bytes, data
     FROM ticket_attachments
     WHERE ticket_id = $1 AND id = $2`,
    [ticketId, attachmentId],
  );
  return rows[0] || null;
}

export async function deleteByIdForTicket(ticketId, attachmentId) {
  const { rows } = await query(
    `DELETE FROM ticket_attachments
     WHERE ticket_id = $1 AND id = $2
     RETURNING id`,
    [ticketId, attachmentId],
  );
  return Boolean(rows[0]);
}
