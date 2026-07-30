import { AppError } from "../errors/AppError.js";
import { ERROR_CODES } from "../constants/index.js";

export function notFoundHandler(req, res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message } });
  }

  // With uuid primary keys, GET /api/tickets/:id with a malformed id (e.g. "not-a-uuid",
  // or an old integer id like "1") makes Postgres raise 22P02 (invalid_text_representation);
  // without this it would otherwise surface as an uncaught 500.
  if (err.code === "22P02") {
    return res.status(400).json({ error: { code: ERROR_CODES.VALIDATION, message: "invalid id format" } });
  }

  console.error(err.stack);
  res.status(500).json({ error: { code: ERROR_CODES.INTERNAL, message: "Something went wrong" } });
}
