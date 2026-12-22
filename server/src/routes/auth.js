import express from "express";
import { register } from "../services/userService.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { getCurrentUser, login, refreshSession } from "../services/authService.js";
import { authLimiter, refreshLimiter } from "../middleware/rateLimiters.js";

const router = express.Router();

router.post("/register", authLimiter, async (req, res, next) => {
  try {
    const result = await register(req.body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/login", authLimiter, async (req, res, next) => {
  try {
    const result = await login(req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/refresh", refreshLimiter, async (req, res, next) => {
  try {
    const result = await refreshSession(req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    res.json({ user: await getCurrentUser(req.user.id) });
  } catch (err) {
    next(err);
  }
});

export default router;
