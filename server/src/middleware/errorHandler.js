import { ApiError } from "../errors/ApiError.js";

export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error(err.stack);
  res.status(500).json({ error: "Internal Server Error" });
}
