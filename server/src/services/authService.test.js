import { describe, it, expect, vi, beforeEach } from "vitest";
import * as userRepository from "../repositories/userRepository.js";
import { verifyPassword } from "../auth/passwords.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../auth/tokens.js";
import { login, refreshSession } from "./authService.js";

vi.mock("../repositories/userRepository.js");
vi.mock("../auth/passwords.js");
vi.mock("../auth/tokens.js");

beforeEach(() => {
  vi.resetAllMocks();
});

const USER = { id: "u1", email: "alice@example.com", name: "Alice Nguyen" };

describe("login", () => {
  it("returns user, access token, and refresh token on valid credentials", async () => {
    userRepository.findByEmailWithHash.mockResolvedValue({
      ...USER,
      password_hash: "hashed",
    });
    verifyPassword.mockResolvedValue(true);
    userRepository.findById.mockResolvedValue(USER);
    signAccessToken.mockReturnValue("access.jwt");
    signRefreshToken.mockReturnValue("refresh.jwt");

    const result = await login({ email: USER.email, password: "password123" });

    expect(userRepository.touchLastLogin).toHaveBeenCalledWith("u1");
    expect(result).toEqual({
      user: USER,
      token: "access.jwt",
      refreshToken: "refresh.jwt",
    });
  });

  it("rejects wrong passwords with 401 UNAUTHENTICATED", async () => {
    userRepository.findByEmailWithHash.mockResolvedValue({
      ...USER,
      password_hash: "hashed",
    });
    verifyPassword.mockResolvedValue(false);

    await expect(
      login({ email: USER.email, password: "wrong" }),
    ).rejects.toMatchObject({ status: 401, code: "UNAUTHENTICATED" });
  });
});

describe("refreshSession", () => {
  it("rejects a missing refresh token", async () => {
    await expect(refreshSession({})).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHENTICATED",
    });
  });

  it("rejects an invalid or expired refresh token", async () => {
    verifyRefreshToken.mockImplementation(() => {
      throw new Error("jwt expired");
    });

    await expect(refreshSession({ refreshToken: "bad" })).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHENTICATED",
    });
  });

  it("rejects when the user no longer exists", async () => {
    verifyRefreshToken.mockReturnValue({ sub: "deleted-user" });
    userRepository.findById.mockResolvedValue(null);

    await expect(refreshSession({ refreshToken: "valid.refresh" })).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHENTICATED",
    });
  });

  it("mints fresh access and refresh tokens for a valid refresh token", async () => {
    verifyRefreshToken.mockReturnValue({ sub: "u1" });
    userRepository.findById.mockResolvedValue(USER);
    signAccessToken.mockReturnValue("new.access.jwt");
    signRefreshToken.mockReturnValue("new.refresh.jwt");

    const result = await refreshSession({ refreshToken: "old.refresh.jwt" });

    expect(result).toEqual({
      user: USER,
      token: "new.access.jwt",
      refreshToken: "new.refresh.jwt",
    });
  });
});
