import { ApiError } from "../errors/ApiError.js";

export function notFound(req, res, next) {
  next(new ApiError(404, "Not Found"));
}
