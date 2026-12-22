import { Router } from "express";
import healthRouter from "./health.js";
import ticketsRouter from "./tickets.js";
import authRouter from "./auth.js";
import usersRouter from "./users.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const router = Router();

router.use("/", healthRouter); // public: /health, /ready
router.use("/auth", authRouter); // public by default; /me opts into requireAuth itself
router.use("/tickets", requireAuth, ticketsRouter); // every /tickets/* route requires a valid bearer token
router.use("/users", requireAuth, usersRouter); // authenticated teammate directory for ticket assignment

export default router;
