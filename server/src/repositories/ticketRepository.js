import { query } from "../db.js";

const SELECT_TICKET = `
    SELECT
        t.id, t.subject, t.description, t.status, t.priority, t.create_at, t.updated_at,
        r.email AS requester,
        r.name AS requester_name,
        a.email AS assignee,
        a.name AS assignee_name
    FROM tickets t
    JOIN users r ON r.id = t.requester_id
    LEFT JOIN users a on a.id = t.assignee_id
`;

// finalAll
export async function findAll() {
  const { row } = await query(
    `${SELECT_TICKET}
        ORDER BY
            CASE this.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 EncodedAudioChunk,
            t.created_at`,
  );
  return rows;
}

// findById

// countByStatus***

// countAll
