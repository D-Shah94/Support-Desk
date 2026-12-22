import { describe, it, expect, vi, beforeEach } from "vitest";
import * as userRepository from "../repositories/userRepository.js";
import { hashPassword } from "../auth/passwords.js";
import { signAccessToken, signRefreshToken } from "../auth/tokens.js";
import { register } from "./userService.js";

vi.mock("../repositories/userRepository.js");
vi.mock("../auth/passwords.js");
vi.mock("../auth/tokens.js");

beforeEach(() => {
  vi.resetAllMocks();
});

const VALID = { email: "alice@example.com", name: "Alice Nguyen", password: "password123" };

describe("register", () => {
  it("rejects a missing email", async () => {
    await expect(register({ ...VALID, email: undefined })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("rejects a missing name", async () => {
    await expect(register({ ...VALID, name: undefined })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("rejects a missing password", async () => {
    await expect(register({ ...VALID, password: undefined })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("rejects a malformed email", async () => {
    await expect(register({ ...VALID, email: "not-an-email" })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("rejects a name over the max length", async () => {
    await expect(register({ ...VALID, name: "a".repeat(201) })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("rejects a password under 8 characters", async () => {
    await expect(register({ ...VALID, password: "short1" })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION",
    });
  });

  it("hashes the password, creates the user, and signs access + refresh tokens on success", async () => {
    hashPassword.mockResolvedValue("hashed:password123");
    userRepository.create.mockResolvedValue({ id: "u1", email: VALID.email, name: VALID.name });
    signAccessToken.mockReturnValue("signed.jwt.token");
    signRefreshToken.mockReturnValue("signed.refresh.token");

    const result = await register(VALID);

    expect(hashPassword).toHaveBeenCalledWith(VALID.password);
    expect(userRepository.create).toHaveBeenCalledWith({
      email: VALID.email,
      name: VALID.name,
      passwordHash: "hashed:password123",
    });
    expect(result).toEqual({
      user: { id: "u1", email: VALID.email, name: VALID.name },
      token: "signed.jwt.token",
      refreshToken: "signed.refresh.token",
    });
  });

  it("turns a duplicate-email unique violation into a 409 conflict", async () => {
    hashPassword.mockResolvedValue("hashed:password123");
    userRepository.create.mockRejectedValue({ code: "23505" });

    await expect(register(VALID)).rejects.toMatchObject({ status: 409, code: "CONFLICT" });
  });

  it("rethrows unrelated repository errors", async () => {
    hashPassword.mockResolvedValue("hashed:password123");
    const dbError = new Error("connection lost");
    userRepository.create.mockRejectedValue(dbError);

    await expect(register(VALID)).rejects.toBe(dbError);
  });
});
