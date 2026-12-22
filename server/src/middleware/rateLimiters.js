import rateLimit from "express-rate-limit";
import { ERROR_CODES } from "../constants/index.js";

function rateLimitHandler(req, res) {
  res.status(429).json({
    error: {
      code: ERROR_CODES.RATE_LIMITED,
      message: "Too many requests, try again later.",
    },
  });
}

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});
