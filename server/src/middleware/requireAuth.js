// answers one question... who are you?

import { verifyAccessToken } from "../auth/tokens.js";
import { AppError } from "../errors/AppError.js";

export function requireAuth(req, res, next) {
  // who head to jwt.verify... most common mistake
  // split the header... value is "Bearer ejshYfhbdu... ".... TWO space separated parts

  const [scheme, token] = (req.get("authorization") || "").split(" ");
  // when your frontend sends a request.... it attaches a header that looks like...
  // Authorization: Bear ejshYfhbdu

  if (scheme !== "Bearer" || !token) {
    return next(AppError.unauthenticated("authentication failed"));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub };
    return next();
  } catch {
    return next(AppError.unauthenticated("invalid or expired token"));
  }
}

