import { query } from "../db.js";

// safe columns to return from API (NON password_hash)
const SAFE_COLUMNS = "id, email, name, created_at, updated_at, last_login_at";

// findByEmail
export async function findByEmail(email) {
  const { rows } = await query(
    `SELECT ${SAFE_COLUMNS} from users WHERE email = $1`,
    [email],
  );
  return rows[0] || null;
}

// findById
export async function findById(id) {
  const { rows } = await query(
    `SELECT ${SAFE_COLUMNS} from users WHERE id = $1`,
    [id],
  );
  return rows[0] || null;
}

// findByEmailWithHash
// the only function that return password_hash... used soley by
export async function findByEmailWithHash(email) {
  const { rows } = await query(
    `SELECT id, email, name, password_hash FROM users where email = $1`,
    [email],
  );
  return rows[0] || null;
}

// create
// take an ALREADY-HASHED password(hasing is the services job, not the repositories)
export async function create({ email, name, passwordHash }) {
  const { rows } = await query(
    `INSERT INTO users (email, name, password_hash)
    VALUES ($1, $2, $3)
    RETURNING ${SAFE_COLUMNS}`,
    [email, name, passwordHash],
  );
  return rows[0];
}

// touchLastLogin
export async function touchLastLogin(id) {
  await query(`UPDATE users SET last_login_at = now() WHERE id = $1`, [id]);
}

// listAll — minimal public teammate directory for assignee selection
export async function listAll() {
  const { rows } = await query(
    `SELECT id, email, name FROM users ORDER BY lower(name), lower(email::text)`,
  );
  return rows;
}
