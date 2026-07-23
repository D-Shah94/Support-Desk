import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { listTickets, getTicketById } from "../services/ticketService.js";

const router = Router();

router.get(
  "/",
  asyncHandler((req, res) => {
    res.json(listTickets());
  }),
);

router.get(
  "/:id",
  asyncHandler((req, res) => {
    res.json(getTicketById(req.params.id));
  }),
);

export default router;
