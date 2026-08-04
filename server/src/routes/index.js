import { Router } from "express";
import healthRouter from "./health.js";
import ticketsRouter from "./tickets.js";
import authRouter from "./auth.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const router = Router();

router.use("/", healthRouter); // public: /health, /ready
router.use("/auth", authRouter); // public by default; /me opts into requireAuth itself
router.use("/tickets", requireAuth, ticketsRouter); // every /tickets/* route requires a valid bearer token

export default router;
