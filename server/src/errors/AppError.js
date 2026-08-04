import { ERROR_CODES } from "../constants/index.js";

export class AppError extends Error {
  constructor(message, status = 500, code = ERROR_CODES.INTERNAL) {
    super(message);
    this.status = status;
    this.code = code;
  }

  static notFound(message) {
    return new AppError(message, 404, ERROR_CODES.NOT_FOUND);
  }

  static validation(message) {
    return new AppError(message, 400, ERROR_CODES.VALIDATION);
  }

  static unauthenticated(message = "authentication required") {
    return new AppError(message, 401, ERROR_CODES.UNAUTHENTICATED);
  }

  static conflict(message = "Conflict with existing resource") {
    return new AppError(message, 409, ERROR_CODES.CONFLICT);
  }
}
