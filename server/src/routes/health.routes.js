import { Router } from "express";
import { countTickets } from "../services/ticketService.js";

const router = Router();

// Liveness only — deliberately never touches the database. If the DB has a
// transient blip but this process is otherwise fine, an orchestrator polling
// this endpoint shouldn't decide the process is dead and kill/restart it.
router.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

router.get("/ready", async (req, res) => {
  try {
    const tickets = await countTickets();
    res.json({ status: "ready", tickets });
  } catch (err) {
    res.status(503).json({ status: "unavailable", error: "database unreachable" });
  }
});

export default router;
