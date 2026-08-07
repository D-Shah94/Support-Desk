import { describe, it, expect } from "vitest";
import { AppError } from "./AppError.js";
import { ERROR_CODES } from "../constants/index.js";

describe("AppError", () => {
  it("defaults to a 500 INTERNAL error", () => {
    const err = new AppError("boom");
    expect(err.status).toBe(500);
    expect(err.code).toBe(ERROR_CODES.INTERNAL);
    expect(err.message).toBe("boom");
  });

  it("notFound() builds a 404 NOT_FOUND error", () => {
    const err = AppError.notFound("Ticket 1 not found");
    expect(err.status).toBe(404);
    expect(err.code).toBe(ERROR_CODES.NOT_FOUND);
    expect(err.message).toBe("Ticket 1 not found");
  });

  it("validation() builds a 400 VALIDATION error", () => {
    const err = AppError.validation("Subject is required");
    expect(err.status).toBe(400);
    expect(err.code).toBe(ERROR_CODES.VALIDATION);
  });

  it("unauthenticated() defaults to a sensible message", () => {
    const err = AppError.unauthenticated();
    expect(err.status).toBe(401);
    expect(err.code).toBe(ERROR_CODES.UNAUTHENTICATED);
    expect(err.message).toBe("authentication required");
  });

  it("conflict() builds a 409 CONFLICT error", () => {
    const err = AppError.conflict("Email is already registered.");
    expect(err.status).toBe(409);
    expect(err.code).toBe(ERROR_CODES.CONFLICT);
  });
});
