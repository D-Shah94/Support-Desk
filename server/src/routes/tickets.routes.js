import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { listTickets } from "../controllers/tickets.controller.js";
import { tickets } from "../data/tickets.js";

const router = Router();

router.get("/", asyncHandler(listTickets));

router.get("/:id", (req, res) => {
  const ticket = tickets.find((t) => t.id === Number(req.params.id));
  if (!ticket) {
    return res.status(404).json({ error: `Ticket ${req.params.id} not found` });
  }

  res.json(ticket);
});

export default router;
