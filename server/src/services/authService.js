// exchange credentials for a token, and give an attacker nothing

import * as userRepository from "../repositories/userRepository.js";
import { verifyPassword } from "../auth/passwords.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../auth/tokens.js";
import { AppError } from "../errors/AppError.js";

const DUMMY_HASH =
  "$2b$12$3mGbr4x0qYjflmwTd8cD7.suq4dIj1HBdEERRB3RqFJTI50Fi2tXW";

export async function login({ email, password }) {
  const account = await userRepository.findByEmailWithHash(email || "");

  const genericFailure = () =>
    AppError.unauthenticated("invalid email or password");

  if (!account) {
    await verifyPassword(password, DUMMY_HASH);
    throw genericFailure();
  }

  const ok = await verifyPassword(password, account.password_hash);
  if (!ok) throw genericFailure();

  await userRepository.touchLastLogin(account.id);

  const user = await userRepository.findById(account.id);
  return {
    user,
    token: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  };
}

export async function refreshSession({ refreshToken } = {}) {
  if (!refreshToken || typeof refreshToken !== "string") {
    throw AppError.unauthenticated("invalid or expired refresh token");
  }

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw AppError.unauthenticated("invalid or expired refresh token");
  }

  const user = await userRepository.findById(payload.sub);
  if (!user) {
    throw AppError.unauthenticated("invalid or expired refresh token");
  }

  return {
    user,
    token: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  };
}

// let a client as "is this sotred token still good, and who is it?"
export async function getCurrentUser(userId) {
  const user = await userRepository.findById(userId);

  if (!user) throw AppError.notFound("user not found");
  return user;
}
