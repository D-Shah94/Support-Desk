import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { listTickets, getTicketById } from "../controllers/tickets.controller.js";

const router = Router();

router.get("/", asyncHandler(listTickets));
router.get("/:id", asyncHandler(getTicketById));

export default router;
