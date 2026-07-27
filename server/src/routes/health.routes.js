import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { countTickets } from "../services/ticketService.js";

const router = Router();

router.get(
  "/health",
  asyncHandler((req, res) => {
    res.json({ status: "ok" });
  }),
);

router.get(
  "/ready",
  asyncHandler((req, res) => {
    res.json({ status: "ready", tickets: countTickets() });
  }),
);

export default router;
