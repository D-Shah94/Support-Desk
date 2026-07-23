import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { listTickets } from "../controllers/tickets.controller.js";

const router = Router();

router.get("/", asyncHandler(listTickets));

export default router;
