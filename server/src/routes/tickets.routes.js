import { Router } from "express";
import { AppError } from "../errors/AppError.js";
import {
  listTickets,
  countOpenTickets,
  getTicketById,
} from "../services/ticketService.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    res.json(await listTickets());
  } catch (err) {
    next(err);
  }
});

// Must come before "/:id" — Express matches routes in registration order, and "/:id"
// matches any single path segment, so "/count" would otherwise be parsed as id = "count".
router.get("/count", async (req, res, next) => {
  try {
    const count = await countOpenTickets();
    res.json({ count });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    res.json(await getTicketById(req.params.id));
  } catch (err) {
    if (err instanceof AppError && err.status === 404) {
      return res.status(404).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
