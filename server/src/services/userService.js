import { AppError } from "../errors/AppError.js";
import { hashPassword } from "../auth/passwords.js";
import { signAccessToken, signRefreshToken } from "../auth/tokens.js";
import * as userRepository from "../repositories/userRepository.js";
import { MAX_USER_NAME } from "../constants/index.js";

// Pragmatic shape check, not full RFC 5322 - just enough to reject obviously-invalid strings.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register({ email, name, password }) {
  // 1: missing fields -> AppError.validation
  // validate BEFORE hashing: hashPassword throws a plain Error, which becomes a 500.
  // Checking here produces a clean 400.
  if (!email || !name || !password) {
    throw AppError.validation(`Email, name, and password are required`);
  }

  if (!EMAIL_RE.test(email)) {
    throw AppError.validation(`Email must be a valid email address`);
  }

  if (name.length > MAX_USER_NAME) {
    throw AppError.validation(`Name must be at most ${MAX_USER_NAME} characters`);
  }

  // 2: password too short -> AppError.validation
  if (password.length < 8) {
    throw AppError.validation(`Password must be at least 8 characters long`);
  }

  // 3. hash it
  const passwordHash = await hashPassword(password);

  try {
    // 4: create user, sign token, return { user, token, refreshToken }
    const user = await userRepository.create({ email, name, passwordHash });
    const token = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    return { user, token, refreshToken };
  } catch (err) {
    // 5: right Postgres code -> AppError.conflict
    if (err.code === "23505") {
      // 23505 is a unique voliation for a "duplicate key" on users.email
      throw AppError.conflict("Email is already registered.");
    }

    // 6: else rethrow
    throw err; // anything else is a real fault - keep it propagating
  }
}

export async function listUsers() {
  return userRepository.listAll();
}
